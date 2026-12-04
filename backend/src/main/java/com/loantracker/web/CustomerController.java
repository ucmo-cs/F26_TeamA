package com.loantracker.web;

import com.loantracker.dto.ApiDtos.*;
import com.loantracker.model.User;
import com.loantracker.security.AuthInterceptor;
import com.loantracker.service.AuthService;
import com.loantracker.service.LoanService;
import com.loantracker.service.TwoFactorService;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/customer")
public class CustomerController {

    private final LoanService loanService;
    private final TwoFactorService twoFactorService;

    public CustomerController(LoanService loanService, TwoFactorService twoFactorService) {
        this.loanService = loanService;
        this.twoFactorService = twoFactorService;
    }

    private User current(HttpServletRequest request) {
        return (User) request.getAttribute(AuthInterceptor.ATTR_USER);
    }

    @GetMapping("/loans")
    public LoansResponse loans(HttpServletRequest request) {
        return new LoansResponse(loanService.customerLoans(current(request)));
    }

    @GetMapping("/loans/{id}")
    public LoanDetailResponse loan(@PathVariable Long id, HttpServletRequest request) {
        return loanService.customerLoan(current(request), id);
    }

    @PutMapping("/profile")
    public UserResponse updateProfile(@RequestBody ProfileUpdateRequest body, HttpServletRequest request) {
        return new UserResponse(loanService.updateProfile(current(request), body));
    }

    @PutMapping("/password")
    public UserResponse changePassword(@RequestBody PasswordChangeRequest body, HttpServletRequest request) {
        return new UserResponse(loanService.changePassword(current(request), body));
    }

    @PostMapping("/2fa/setup")
    public TwoFactorSetupResponse beginTwoFactor(HttpServletRequest request) {
        return twoFactorService.beginTotpSetup(current(request));
    }

    @DeleteMapping("/2fa/setup")
    public OkResponse cancelTwoFactor(HttpServletRequest request) {
        twoFactorService.cancelTotpSetup(current(request));
        return new OkResponse(true);
    }

    @PostMapping("/2fa/confirm")
    public TwoFactorConfirmResponse confirmTwoFactor(
            @RequestBody TwoFactorConfirmRequest body,
            HttpServletRequest request
    ) {
        User user = current(request);
        List<String> backupCodes = twoFactorService.confirmTotp(user, body.code());
        return new TwoFactorConfirmResponse(AuthService.toDto(user), backupCodes);
    }

    @PostMapping("/2fa/disable")
    public UserResponse disableTwoFactor(@RequestBody TwoFactorDisableRequest body, HttpServletRequest request) {
        User user = current(request);
        twoFactorService.disableTotp(user, body.password(), body.code());
        return new UserResponse(AuthService.toDto(user));
    }

    @PutMapping("/2fa/email")
    public UserResponse emailTwoFactor(@RequestBody TwoFactorEmailRequest body, HttpServletRequest request) {
        User user = current(request);
        twoFactorService.setEmailEnabled(user, body.password(), Boolean.TRUE.equals(body.enabled()));
        return new UserResponse(AuthService.toDto(user));
    }

    @PostMapping("/loans/{id}/schedule")
    @ResponseStatus(HttpStatus.CREATED)
    public ScheduleResponse schedule(
            @PathVariable Long id,
            @RequestBody ScheduleRequest body,
            HttpServletRequest request
    ) {
        return loanService.schedulePayment(current(request), id, body);
    }

    @PostMapping("/loans/{id}/payments")
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse payNow(
            @PathVariable Long id,
            @RequestBody PaymentRequest body,
            HttpServletRequest request
    ) {
        return loanService.recordPayment(current(request), id, body);
    }
}
