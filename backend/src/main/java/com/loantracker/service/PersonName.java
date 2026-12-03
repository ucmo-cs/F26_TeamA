package com.loantracker.service;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** First and last names are required and cannot contain digits. */
public final class PersonName {

    private PersonName() {}

    public static String[] require(String firstName, String lastName, String fullName) {
        String first = normalize(firstName);
        String last = normalize(lastName);
        if (first.isBlank() && last.isBlank() && fullName != null && !fullName.isBlank()) {
            String trimmed = normalize(fullName);
            int space = trimmed.indexOf(' ');
            if (space > 0) {
                first = trimmed.substring(0, space);
                last = trimmed.substring(space + 1).trim();
            }
        }
        rejectDigits(first, "First name");
        rejectDigits(last, "Last name");
        return new String[] {first, last};
    }

    public static String normalize(String value) {
        if (value == null) return "";
        return value.trim().replaceAll("\\s+", " ");
    }

    private static void rejectDigits(String value, String label) {
        if (value.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, label + " is required");
        }
        if (value.chars().anyMatch(Character::isDigit)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, label + " cannot include numbers");
        }
    }
}
