package com.shramsetu.service;

import com.shramsetu.dto.Responses.VoiceParseResponse;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class SpeechParsingServiceTest {

    private final SpeechParsingService parser = new SpeechParsingService();

    @Test
    void parsesElectricianJobUtteranceDeterministically() {
        String text = "I am working as an electrician for 10 days. My daily wage is 800 rupees. Payment will be made after the work is completed.";
        VoiceParseResponse res = parser.parse(text, "en-IN", "AUTO");

        assertEquals("JOB", res.intent());
        assertEquals("Electrician", res.workType());
        assertEquals(new BigDecimal("800"), res.dailyWage());
        assertEquals(10, res.durationDays());
        assertEquals("After work is completed", res.paymentTerms());
        assertNull(res.employerName()); // Never invented when missing
        assertTrue(res.missingFields().contains("workingHours"));
    }

    @Test
    void parsesCompletedWorkdaysUtterance() {
        VoiceParseResponse res = parser.parse("I completed 5 working days.", "en-IN", "AUTO");

        assertEquals("WORKDAY", res.intent());
        assertEquals(5, res.completedDays());
    }

    @Test
    void parsesPaymentUtterance() {
        VoiceParseResponse res = parser.parse("I received 2000 rupees today.", "en-IN", "AUTO");

        assertEquals("PAYMENT", res.intent());
        assertEquals(new BigDecimal("2000"), res.paymentAmount());
        assertNotNull(res.paymentDate());
    }
}
