package com.loantracker.service;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class TotpServiceTest {

    @Test
    void acceptsTheCurrentStepAndOneNeighbor() {
        TotpService totp = new TotpService();
        String secret = totp.generateSecret();
        long now = 1_700_000_000_000L;

        assertTrue(totp.verifyAt(secret, totp.codeAt(secret, now), now));
        assertTrue(totp.verifyAt(secret, totp.codeAt(secret, now - 30_000), now));
        assertTrue(totp.verifyAt(secret, totp.codeAt(secret, now + 30_000), now));
        assertFalse(totp.verifyAt(secret, totp.codeAt(secret, now - 90_000), now));
        assertFalse(totp.verifyAt(secret, "000000".equals(totp.codeAt(secret, now)) ? "111111" : "000000", now));
    }

    @Test
    void rejectsMalformedCodes() {
        TotpService totp = new TotpService();
        String secret = totp.generateSecret();
        assertFalse(totp.verify(secret, "12"));
        assertFalse(totp.verify(secret, "abcdef"));
        assertFalse(totp.verify(null, "123456"));
    }
}
