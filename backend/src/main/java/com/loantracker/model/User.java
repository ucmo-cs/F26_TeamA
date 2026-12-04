package com.loantracker.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String username;

    /** Plain text per assignment (encryption not required). */
    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Column(nullable = false)
    private String name;

    @Column(name = "first_name")
    private String firstName = "";

    @Column(name = "last_name")
    private String lastName = "";

    @Column(nullable = false)
    private String email;

    private String phone = "";

    @Column(name = "bank_details")
    private String bankDetails = "Not provided";

    @Column(name = "bank_name")
    private String bankName = "";

    @Column(name = "routing_number")
    private String routingNumber = "";

    @Column(name = "account_number")
    private String accountNumber = "";

    /** False until the customer replaces the password issued with their account. */
    @Column(name = "password_changed")
    private Boolean passwordChanged = false;

    /** Base32 secret for an authenticator app. Unused until {@code totpEnabled} is true. */
    @Column(name = "totp_secret", length = 64)
    private String totpSecret;

    @Column(name = "totp_enabled")
    private Boolean totpEnabled = false;

    @Column(name = "email_2fa_enabled")
    private Boolean emailTwoFactorEnabled = false;

    @Column(name = "email_otp_hash", length = 64)
    private String emailOtpHash;

    @Column(name = "email_otp_expires")
    private LocalDateTime emailOtpExpires;

    @Column(name = "email_otp_sent_at")
    private LocalDateTime emailOtpSentAt;

    @Column(name = "email_otp_attempts")
    private Integer emailOtpAttempts = 0;

    @Column(name = "email_otp_delivered")
    private Boolean emailOtpDelivered = false;

    /** Comma-separated SHA-256 hashes of unused backup codes. */
    @Column(name = "backup_codes", length = 1024)
    private String backupCodes;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getFirstName() { return firstName == null ? "" : firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }

    public String getLastName() { return lastName == null ? "" : lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }

    public void setFullName(String firstName, String lastName) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.name = firstName + " " + lastName;
    }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getBankDetails() { return bankDetails; }
    public void setBankDetails(String bankDetails) { this.bankDetails = bankDetails; }

    public String getBankName() { return bankName == null ? "" : bankName; }
    public void setBankName(String bankName) { this.bankName = bankName; }

    public String getRoutingNumber() { return routingNumber == null ? "" : routingNumber; }
    public void setRoutingNumber(String routingNumber) { this.routingNumber = routingNumber; }

    public String getAccountNumber() { return accountNumber == null ? "" : accountNumber; }
    public void setAccountNumber(String accountNumber) { this.accountNumber = accountNumber; }

    public boolean isPasswordChanged() { return Boolean.TRUE.equals(passwordChanged); }
    public void setPasswordChanged(boolean passwordChanged) { this.passwordChanged = passwordChanged; }

    public String getTotpSecret() { return totpSecret; }
    public void setTotpSecret(String totpSecret) { this.totpSecret = totpSecret; }

    public boolean isTotpEnabled() { return Boolean.TRUE.equals(totpEnabled); }
    public void setTotpEnabled(boolean totpEnabled) { this.totpEnabled = totpEnabled; }

    public boolean isTotpPending() {
        return totpSecret != null && !totpSecret.isBlank() && !isTotpEnabled();
    }

    public boolean isEmailTwoFactorEnabled() { return Boolean.TRUE.equals(emailTwoFactorEnabled); }
    public void setEmailTwoFactorEnabled(boolean emailTwoFactorEnabled) {
        this.emailTwoFactorEnabled = emailTwoFactorEnabled;
    }

    public boolean requiresTwoFactor() {
        return isTotpEnabled() || isEmailTwoFactorEnabled();
    }

    public String getEmailOtpHash() { return emailOtpHash; }
    public void setEmailOtpHash(String emailOtpHash) { this.emailOtpHash = emailOtpHash; }

    public LocalDateTime getEmailOtpExpires() { return emailOtpExpires; }
    public void setEmailOtpExpires(LocalDateTime emailOtpExpires) {
        this.emailOtpExpires = emailOtpExpires;
    }

    public LocalDateTime getEmailOtpSentAt() { return emailOtpSentAt; }
    public void setEmailOtpSentAt(LocalDateTime emailOtpSentAt) {
        this.emailOtpSentAt = emailOtpSentAt;
    }

    public int getEmailOtpAttempts() { return emailOtpAttempts == null ? 0 : emailOtpAttempts; }
    public void setEmailOtpAttempts(int emailOtpAttempts) { this.emailOtpAttempts = emailOtpAttempts; }

    public boolean isEmailOtpDelivered() { return Boolean.TRUE.equals(emailOtpDelivered); }
    public void setEmailOtpDelivered(boolean emailOtpDelivered) { this.emailOtpDelivered = emailOtpDelivered; }

    public String getBackupCodes() { return backupCodes; }
    public void setBackupCodes(String backupCodes) { this.backupCodes = backupCodes; }
}
