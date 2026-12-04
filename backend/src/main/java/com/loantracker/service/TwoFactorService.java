package com.loantracker.service;

import com.loantracker.dto.ApiDtos.EmailCodeResponse;
import com.loantracker.dto.ApiDtos.TwoFactorSetupResponse;
import com.loantracker.model.Role;
import com.loantracker.model.User;
import com.loantracker.repository.UserRepository;
import com.loantracker.security.JwtService;
import io.jsonwebtoken.Claims;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class TwoFactorService {

    private static final char[] BACKUP_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();
    private static final int EMAIL_CODE_MINUTES = 10;
    private static final int MAX_ATTEMPTS = 5;

    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final TotpService totpService;
    private final EmailService emailService;
    private final SecureRandom random = new SecureRandom();
    private final ConcurrentHashMap<String, Integer> challengeAttempts = new ConcurrentHashMap<>();

    public TwoFactorService(
            UserRepository userRepository,
            JwtService jwtService,
            TotpService totpService,
            EmailService emailService
    ) {
        this.userRepository = userRepository;
        this.jwtService = jwtService;
        this.totpService = totpService;
        this.emailService = emailService;
    }

    public List<String> methods(User user) {
        List<String> methods = new ArrayList<>();
        if (user.isTotpEnabled()) methods.add("totp");
        if (user.isEmailTwoFactorEnabled()) methods.add("email");
        return methods;
    }

    public static String maskEmail(String email) {
        if (email == null || email.isBlank() || !email.contains("@")) return "your email";
        int at = email.indexOf('@');
        String name = email.substring(0, at);
        String domain = email.substring(at);
        if (name.length() <= 1) return "*" + domain;
        return name.charAt(0) + "***" + domain;
    }

    /**
     * Sends a code when email is the only factor. If a code was just sent, the existing one stays valid.
     * @return whether SMTP accepted the message (false when mail is logged only)
     */
    @Transactional
    public boolean issueEmailCodeForLogin(User user) {
        if (user.getEmailOtpSentAt() != null
                && user.getEmailOtpSentAt().isAfter(LocalDateTime.now().minusSeconds(30))
                && user.getEmailOtpHash() != null
                && user.getEmailOtpExpires() != null
                && user.getEmailOtpExpires().isAfter(LocalDateTime.now())) {
            return user.isEmailOtpDelivered();
        }
        return issueEmailCode(user);
    }

    @Transactional
    public TwoFactorSetupResponse beginTotpSetup(User user) {
        requireCustomer(user);
        if (user.isTotpEnabled()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Authenticator is already on. Turn it off before setting it up again.");
        }
        String secret = totpService.generateSecret();
        user.setTotpSecret(secret);
        user.setTotpEnabled(false);
        userRepository.save(user);
        String account = user.getEmail() != null && !user.getEmail().isBlank()
                ? user.getEmail()
                : user.getUsername();
        return new TwoFactorSetupResponse(secret, totpService.otpauthUrl(account, secret));
    }

    @Transactional
    public void cancelTotpSetup(User user) {
        requireCustomer(user);
        if (user.isTotpEnabled()) return;
        user.setTotpSecret(null);
        userRepository.save(user);
    }

    @Transactional
    public List<String> confirmTotp(User user, String code) {
        requireCustomer(user);
        if (user.isTotpEnabled()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Authenticator is already on.");
        }
        if (user.getTotpSecret() == null || user.getTotpSecret().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start authenticator setup first.");
        }
        if (!totpService.verify(user.getTotpSecret(), digits(code))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "That code is incorrect or expired.");
        }
        List<String> backupCodes = generateBackupCodes();
        user.setBackupCodes(hashList(user.getId(), backupCodes));
        user.setTotpEnabled(true);
        userRepository.save(user);
        return backupCodes;
    }

    @Transactional
    public void disableTotp(User user, String password, String code) {
        requireCustomer(user);
        requirePassword(user, password);
        if (!user.isTotpEnabled()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Authenticator is already off.");
        }
        if (!matchesTotpOrBackup(user, code)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "That code is incorrect or expired.");
        }
        user.setTotpEnabled(false);
        user.setTotpSecret(null);
        user.setBackupCodes(null);
        userRepository.save(user);
    }

    @Transactional
    public void setEmailEnabled(User user, String password, boolean enabled) {
        requireCustomer(user);
        requirePassword(user, password);
        if (enabled && (user.getEmail() == null || user.getEmail().isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Add an email address before turning this on.");
        }
        user.setEmailTwoFactorEnabled(enabled);
        if (!enabled) {
            clearEmailOtp(user);
        }
        userRepository.save(user);
    }

    @Transactional
    public User verifyChallenge(String challengeToken, String rawCode) {
        Claims claims = readChallenge(challengeToken);
        String jti = claims.getId();
        int attempts = challengeAttempts.getOrDefault(jti, 0);
        if (attempts >= MAX_ATTEMPTS) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Too many attempts. Sign in again.");
        }
        User user = userRepository.findById(Long.valueOf(claims.getSubject()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in again."));
        if (!user.requiresTwoFactor()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in again.");
        }
        if (!consumeFactor(user, rawCode)) {
            challengeAttempts.put(jti, attempts + 1);
            if (challengeAttempts.size() > 500) challengeAttempts.clear();
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "That code is incorrect or expired.");
        }
        challengeAttempts.remove(jti);
        return user;
    }

    @Transactional
    public EmailCodeResponse sendEmailForChallenge(String challengeToken) {
        Claims claims = readChallenge(challengeToken);
        User user = userRepository.findById(Long.valueOf(claims.getSubject()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in again."));
        if (!user.isEmailTwoFactorEnabled()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Email codes are not turned on for this account.");
        }
        if (user.getEmailOtpSentAt() != null
                && user.getEmailOtpSentAt().isAfter(LocalDateTime.now().minusSeconds(30))) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS, "Wait a moment before requesting another code.");
        }
        boolean mailed = issueEmailCode(user);
        return new EmailCodeResponse(true, maskEmail(user.getEmail()), mailed);
    }

    private boolean issueEmailCode(User user) {
        int value = random.nextInt(1_000_000);
        String code = String.format("%06d", value);
        user.setEmailOtpHash(hashCode(user.getId(), code));
        user.setEmailOtpExpires(LocalDateTime.now().plusMinutes(EMAIL_CODE_MINUTES));
        user.setEmailOtpSentAt(LocalDateTime.now());
        user.setEmailOtpAttempts(0);
        user.setEmailOtpDelivered(false);
        userRepository.save(user);
        boolean mailed = emailService.sendSignInCode(user, code);
        user.setEmailOtpDelivered(mailed);
        userRepository.save(user);
        return mailed;
    }

    private boolean consumeFactor(User user, String rawCode) {
        String code = normalize(rawCode);
        if (code.isEmpty()) return false;
        if (code.matches("\\d{6}")) {
            if (user.isTotpEnabled() && totpService.verify(user.getTotpSecret(), code)) {
                return true;
            }
            return consumeEmailCode(user, code);
        }
        return consumeBackupCode(user, code);
    }

    private boolean matchesTotpOrBackup(User user, String rawCode) {
        String code = normalize(rawCode);
        if (code.matches("\\d{6}") && totpService.verify(user.getTotpSecret(), code)) {
            return true;
        }
        return consumeBackupCode(user, code);
    }

    private boolean consumeEmailCode(User user, String code) {
        if (!user.isEmailTwoFactorEnabled() || user.getEmailOtpHash() == null || user.getEmailOtpExpires() == null) {
            return false;
        }
        if (user.getEmailOtpExpires().isBefore(LocalDateTime.now()) || user.getEmailOtpAttempts() >= MAX_ATTEMPTS) {
            clearEmailOtp(user);
            userRepository.save(user);
            return false;
        }
        boolean match = MessageDigest.isEqual(
                user.getEmailOtpHash().getBytes(StandardCharsets.UTF_8),
                hashCode(user.getId(), code).getBytes(StandardCharsets.UTF_8));
        if (!match) {
            user.setEmailOtpAttempts(user.getEmailOtpAttempts() + 1);
            userRepository.save(user);
            return false;
        }
        clearEmailOtp(user);
        userRepository.save(user);
        return true;
    }

    private boolean consumeBackupCode(User user, String code) {
        if (code.length() != 8 || user.getBackupCodes() == null || user.getBackupCodes().isBlank()) {
            return false;
        }
        String hashed = hashCode(user.getId(), code);
        List<String> remaining = new ArrayList<>(Arrays.asList(user.getBackupCodes().split(",")));
        boolean found = false;
        for (int i = 0; i < remaining.size(); i++) {
            if (MessageDigest.isEqual(
                    remaining.get(i).getBytes(StandardCharsets.UTF_8),
                    hashed.getBytes(StandardCharsets.UTF_8))) {
                remaining.remove(i);
                found = true;
                break;
            }
        }
        if (!found) return false;
        user.setBackupCodes(remaining.isEmpty() ? null : String.join(",", remaining));
        userRepository.save(user);
        return true;
    }

    private Claims readChallenge(String token) {
        if (token == null || token.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in again.");
        }
        try {
            Claims claims = jwtService.parse(token);
            if (!"2fa".equals(claims.get("purpose", String.class))) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in again.");
            }
            return claims;
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "Sign-in expired. Enter your password again.");
        }
    }

    private void clearEmailOtp(User user) {
        user.setEmailOtpHash(null);
        user.setEmailOtpExpires(null);
        user.setEmailOtpAttempts(0);
        user.setEmailOtpDelivered(false);
    }

    private List<String> generateBackupCodes() {
        List<String> codes = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            StringBuilder raw = new StringBuilder();
            for (int j = 0; j < 8; j++) {
                raw.append(BACKUP_ALPHABET[random.nextInt(BACKUP_ALPHABET.length)]);
            }
            codes.add(raw.substring(0, 4) + "-" + raw.substring(4));
        }
        return codes;
    }

    private String hashList(Long userId, List<String> codes) {
        List<String> hashes = new ArrayList<>();
        for (String code : codes) {
            hashes.add(hashCode(userId, normalize(code)));
        }
        return String.join(",", hashes);
    }

    private String hashCode(Long userId, String normalized) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] bytes = digest.digest((userId + ":" + normalized).getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (byte b : bytes) hex.append(String.format("%02x", b));
            return hex.toString();
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static String normalize(String raw) {
        if (raw == null) return "";
        return raw.replaceAll("[\\s-]", "").trim().toUpperCase();
    }

    private static String digits(String raw) {
        return normalize(raw);
    }

    private void requireCustomer(User user) {
        if (user.getRole() != Role.customer) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Two-factor authentication is for customer accounts.");
        }
    }

    private void requirePassword(User user, String password) {
        if (password == null || !user.getPassword().equals(password)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
    }
}
