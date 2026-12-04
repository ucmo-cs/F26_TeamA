package com.loantracker.service;

import com.loantracker.model.EmailLog;
import com.loantracker.model.Loan;
import com.loantracker.model.PaymentSchedule;
import com.loantracker.model.User;
import com.loantracker.repository.EmailLogRepository;
import jakarta.mail.internet.MimeMessage;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

/**
 * Sends real SMTP email (when enabled) and always logs a copy in email_log.
 */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private static final DateTimeFormatter DATE_FMT =
            DateTimeFormatter.ofPattern("MMMM d, yyyy", Locale.US);

    private final EmailLogRepository emailLogRepository;
    private final JavaMailSender mailSender;
    private final boolean mailEnabled;
    private final String fromAddress;

    public EmailService(
            EmailLogRepository emailLogRepository,
            JavaMailSender mailSender,
            @Value("${app.mail.enabled:false}") boolean mailEnabled,
            @Value("${app.mail.from:}") String fromAddress,
            @Value("${spring.mail.username:}") String mailUsername
    ) {
        this.emailLogRepository = emailLogRepository;
        this.mailSender = mailSender;
        this.mailEnabled = mailEnabled;
        this.fromAddress = (fromAddress == null || fromAddress.isBlank()) ? mailUsername : fromAddress;
    }

    public EmailLog send(String to, String subject, String body) {
        String statusNote = "";
        if (mailEnabled && fromAddress != null && !fromAddress.isBlank()) {
            try {
                MimeMessage message = mailSender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
                helper.setFrom(fromAddress);
                helper.setTo(to);
                helper.setSubject(subject);
                helper.setText(body, false);
                mailSender.send(message);
                statusNote = "\n\n[SMTP: sent successfully]";
                log.info("Email sent via SMTP -> {} | {}", to, subject);
            } catch (Exception ex) {
                statusNote = "\n\n[SMTP ERROR: " + ex.getMessage() + "]";
                log.error("Failed to send email to {}: {}", to, ex.getMessage());
            }
        } else {
            statusNote = "\n\n[SMTP disabled — set app.mail.enabled=true and MAIL_USERNAME / MAIL_PASSWORD]";
            log.warn("Email logged only (SMTP disabled) -> {} | {}", to, subject);
        }

        EmailLog entry = new EmailLog();
        entry.setToEmail(to);
        entry.setSubject(subject);
        entry.setBody(body + statusNote);
        return emailLogRepository.save(entry);
    }

    public void sendAccountCreated(User customer, String plainPassword, Loan loan) {
        String body = """
                Hi %s,

                A loan account has been created for you in OweLess.

                Login details:
                Username: %s
                Password: %s

                Loan details:
                Original amount: $%s
                Interest rate: %s%%
                Date taken out: %s

                Please log in to the customer portal to review your loan and schedule payments.
                """.formatted(
                customer.getName(),
                customer.getUsername(),
                plainPassword,
                loan.getOriginalAmount().setScale(2),
                loan.getRate().stripTrailingZeros().toPlainString(),
                loan.getDateTaken().format(DATE_FMT)
        );
        send(customer.getEmail(), "Your OweLess account", body);
    }

    public void sendScheduleConfirmation(User customer, Loan loan, PaymentSchedule schedule) {
        String body = """
                Hi %s,

                Your payment schedule for loan #%d has been saved.

                Amount: $%s
                Frequency: %s
                Next payment: %s
                Remaining balance: $%s
                """.formatted(
                customer.getName(),
                loan.getId(),
                schedule.getAmount().setScale(2),
                schedule.getFrequency(),
                schedule.getNextPaymentDate().format(DATE_FMT),
                loan.getBalance().setScale(2)
        );
        send(customer.getEmail(), "Payment schedule confirmed — OweLess", body);
    }

    public void sendProfileUpdated(User customer) {
        String body = """
                Hi %s,

                Your account information was updated.

                Email: %s
                Phone: %s
                Bank details: %s
                """.formatted(
                customer.getName(),
                customer.getEmail(),
                customer.getPhone() == null || customer.getPhone().isBlank() ? "—" : customer.getPhone(),
                customer.getBankDetails()
        );
        send(customer.getEmail(), "Profile updated — OweLess", body);
    }

    /** @return true when SMTP accepted the message */
    public boolean sendSignInCode(User customer, String code) {
        String body = """
                Hi %s,

                Your OweLess sign-in code is %s.

                It expires in 10 minutes. If you did not try to sign in, you can ignore this email.
                """.formatted(customer.getName(), code);
        EmailLog entry = send(customer.getEmail(), "Your OweLess sign-in code", body);
        String logged = entry.getBody() == null ? "" : entry.getBody();
        return logged.contains("[SMTP: sent successfully]");
    }

    public void sendPasswordChanged(User customer) {
        String body = """
                Hi %s,

                The password on your OweLess account was changed.
                Use the new password the next time you sign in.

                If you did not make this change, contact your lender.
                """.formatted(customer.getName());
        send(customer.getEmail(), "Password changed — OweLess", body);
    }

    public void sendPaymentReceived(User customer, Loan loan, BigDecimal amount, LocalDate date) {
        String body = """
                Hi %s,

                We received your payment of $%s on %s.

                Loan #%d
                Updated balance: $%s

                Thank you for your payment.
                """.formatted(
                customer.getName(),
                amount.setScale(2),
                date.format(DATE_FMT),
                loan.getId(),
                loan.getBalance().setScale(2)
        );
        send(customer.getEmail(), "Payment received — OweLess", body);
    }
}
