package com.loantracker.dto;

import com.loantracker.model.PaymentFrequency;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public final class ApiDtos {
    private ApiDtos() {}

    public record LoginRequest(String username, String password, String role) {}

    public record UserDto(
            Long id,
            String username,
            String role,
            String name,
            String email,
            String phone,
            String bankDetails,
            String firstName,
            String lastName,
            String bankName,
            String routingNumber,
            String accountNumber,
            boolean passwordChanged,
            boolean totpEnabled,
            boolean emailTwoFactorEnabled,
            boolean totpPending
    ) {}

    public record LoginResponse(
            String token,
            UserDto user,
            boolean twoFactorRequired,
            String challengeToken,
            List<String> methods,
            String emailHint,
            boolean emailSent,
            boolean emailDelivered
    ) {
        public static LoginResponse authenticated(String token, UserDto user) {
            return new LoginResponse(token, user, false, null, List.of(), null, false, false);
        }

        public static LoginResponse challenge(
                String challengeToken,
                List<String> methods,
                String emailHint,
                boolean emailSent,
                boolean emailDelivered
        ) {
            return new LoginResponse(
                    null, null, true, challengeToken, methods, emailHint, emailSent, emailDelivered);
        }
    }

    public record TwoFactorVerifyRequest(String challengeToken, String code) {}

    public record TwoFactorChallengeRequest(String challengeToken) {}

    public record EmailCodeResponse(boolean ok, String emailHint, boolean mailed) {}

    public record TwoFactorSetupResponse(String secret, String otpauthUrl) {}

    public record TwoFactorConfirmRequest(String code) {}

    public record TwoFactorConfirmResponse(UserDto user, List<String> backupCodes) {}

    public record TwoFactorEmailRequest(String password, Boolean enabled) {}

    public record TwoFactorDisableRequest(String password, String code) {}

    public record ScheduleDto(
            Long id,
            BigDecimal amount,
            String frequency,
            LocalDate next_payment_date,
            boolean active
    ) {}

    public record LoanDto(
            Long id,
            String name,
            String email,
            String phone,
            String bank,
            LocalDate date_taken,
            BigDecimal original_amount,
            BigDecimal balance,
            BigDecimal rate,
            Integer term_months,
            String status,
            BigDecimal suggested_monthly,
            BigDecimal minimum_payment,
            Integer months_remaining,
            LocalDate projected_payoff,
            String projected_payoff_display,
            String date_taken_display,
            ScheduleDto schedule,
            Map<String, BigDecimal> minimums_by_frequency
    ) {}

    public record CreateLoanRequest(
            String name,
            String firstName,
            String lastName,
            String email,
            String phone,
            LocalDate date,
            BigDecimal original,
            BigDecimal rate,
            Integer term_months
    ) {}

    public record ProfileUpdateRequest(
            String name,
            String firstName,
            String lastName,
            String email,
            String phone,
            String bankDetails,
            String bank,
            String bankName,
            String routingNumber,
            String accountNumber,
            Boolean clearBank
    ) {}

    public record PasswordChangeRequest(String currentPassword, String newPassword) {}

    public record PaymentRequest(BigDecimal amount) {}

    public record PaymentDto(
            Long id,
            BigDecimal amount,
            LocalDate payment_date,
            String method
    ) {}

    public record ScheduleRequest(
            BigDecimal amount,
            PaymentFrequency frequency,
            LocalDate next_payment_date
    ) {}

    public record EmailDto(
            Long id,
            String to_email,
            String subject,
            String body,
            LocalDateTime sent_at
    ) {}

    public record LoansResponse(List<LoanDto> loans) {}
    public record LoanDetailResponse(LoanDto loan, List<PaymentDto> payments) {}
    public record ScheduleResponse(ScheduleDto schedule, LoanDto loan) {}
    public record PaymentResponse(PaymentDto payment, LoanDto loan) {}
    public record EmailsResponse(List<EmailDto> emails) {}
    public record UserResponse(UserDto user) {}
    public record ErrorResponse(String error) {}
    public record OkResponse(boolean ok) {}
    public record CreateLoanResponse(LoanDto loan, BigDecimal suggested_monthly) {}
}
