package com.loantracker.service;

import com.loantracker.model.User;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Bank name plus routing and account numbers stored on the customer. */
public final class BankInfo {

    private BankInfo() {}

    /**
     * @param clear when true and every field is blank, remove bank details on file
     */
    public static void apply(
            User user,
            String bankName,
            String routingNumber,
            String accountNumber,
            boolean clear
    ) {
        String name = bankName == null ? "" : bankName.trim();
        String routing = digits(routingNumber);
        String account = digits(accountNumber);
        boolean any = !name.isBlank() || !routing.isBlank() || !account.isBlank();

        if (!any) {
            if (clear) {
                user.setBankName("");
                user.setRoutingNumber("");
                user.setAccountNumber("");
                user.setBankDetails("Not provided");
            }
            return;
        }

        if (name.isBlank() || routing.isBlank() || account.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Bank name, routing number, and account number are all required");
        }
        if (!routing.matches("\\d{9}")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Routing number must be 9 digits");
        }
        if (!account.matches("\\d{4,17}")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Account number must be 4 to 17 digits");
        }

        String last4 = account.substring(account.length() - 4);
        user.setBankName(name);
        user.setRoutingNumber(routing);
        user.setAccountNumber(account);
        user.setBankDetails(name + " — routing " + routing + " — account ending in " + last4);
    }

    private static String digits(String value) {
        if (value == null) return "";
        return value.replaceAll("\\s+", "");
    }
}
