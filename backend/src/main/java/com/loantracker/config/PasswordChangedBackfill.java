package com.loantracker.config;

import com.loantracker.model.Role;
import com.loantracker.model.User;
import com.loantracker.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Existing customers who already picked their own password should not see the
 * "change your password" warning. The issued password is customer123.
 */
@Component
@Order(20)
public class PasswordChangedBackfill implements CommandLineRunner {

    private static final String ISSUED_PASSWORD = "customer123";

    private final UserRepository userRepository;

    public PasswordChangedBackfill(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public void run(String... args) {
        for (User user : userRepository.findAll()) {
            if (user.getRole() != Role.customer || user.isPasswordChanged()) {
                continue;
            }
            if (user.getPassword() != null && !ISSUED_PASSWORD.equals(user.getPassword())) {
                user.setPasswordChanged(true);
                userRepository.save(user);
            }
        }
    }
}
