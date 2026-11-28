package com.shramsetu.service;

import com.shramsetu.dto.Responses.VoiceParseResponse;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Deterministic rule-based speech-to-fields parser for ShramSetu.
 * This service uses explicit keyword matching and regular expressions—not an LLM.
 * Missing or unrecognized values are never invented; they are reported in missingFields.
 */
@Service
public class SpeechParsingService {

    private static final Map<String, String> WORK_TYPE_KEYWORDS = Map.ofEntries(
            Map.entry("electrician", "Electrician"),
            Map.entry("electrical", "Electrician"),
            Map.entry("wiring", "Electrician"),
            Map.entry("बिजली", "Electrician"),
            Map.entry("इलेक्ट्रीशियन", "Electrician"),
            Map.entry("ಎಲೆಕ್ಟ್ರಿಷಿಯನ್", "Electrician"),
            Map.entry("ఎలక్ట్రీషియన్", "Electrician"),
            Map.entry("எலக்ட்ரீஷியன்", "Electrician"),

            Map.entry("plumber", "Plumber"),
            Map.entry("plumbing", "Plumber"),
            Map.entry("pipe", "Plumber"),
            Map.entry("नल", "Plumber"),
            Map.entry("प्लंबर", "Plumber"),
            Map.entry("ಪ್ಲಂಬರ್", "Plumber"),
            Map.entry("ప్లంబర్", "Plumber"),
            Map.entry("பிளம்பர்", "Plumber"),

            Map.entry("painter", "Painter"),
            Map.entry("painting", "Painter"),
            Map.entry("पेंटर", "Painter"),
            Map.entry("ಪೇಂಟರ್", "Painter"),
            Map.entry("పెయింటర్", "Painter"),
            Map.entry("பெயிண்டர்", "Painter"),

            Map.entry("carpenter", "Carpenter"),
            Map.entry("woodwork", "Carpenter"),
            Map.entry("बढ़ई", "Carpenter"),
            Map.entry("कारपेंटर", "Carpenter"),
            Map.entry("ಬಡಗಿ", "Carpenter"),
            Map.entry("కార్పెంటర్", "Carpenter"),
            Map.entry("தச்சர்", "Carpenter"),

            Map.entry("construction", "Construction worker"),
            Map.entry("mason", "Construction worker"),
            Map.entry("labour", "Construction worker"),
            Map.entry("labor", "Construction worker"),
            Map.entry("मजदूर", "Construction worker"),
            Map.entry("मिस्त्री", "Construction worker"),
            Map.entry("ಕಟ್ಟಡ", "Construction worker"),
            Map.entry("కూలి", "Construction worker"),
            Map.entry("கட்டுமான", "Construction worker"),

            Map.entry("domestic", "Domestic worker"),
            Map.entry("housekeeping", "Domestic worker"),
            Map.entry("cleaning", "Domestic worker"),
            Map.entry("cooking", "Domestic worker"),
            Map.entry("घरेलू", "Domestic worker"),
            Map.entry("ಮನೆಗೆಲಸ", "Domestic worker"),
            Map.entry("ఇంటి పని", "Domestic worker"),
            Map.entry("வீட்டு வேலை", "Domestic worker")
    );

    private static final Pattern WAGE_PATTERN = Pattern.compile(
            "(?:daily\\s+wage\\s+(?:is|of)?|wage\\s+(?:is|of)?|rate\\s+(?:is|of)?|रुपये|रुपए|రూపాయలు|ರೂಪಾಯಿ|ரூபாய்|rs\\.?|inr|₹)\\s*(\\d{2,6})|(\\d{2,6})\\s*(?:rupees|rs\\.?|inr|रुपये|रुपए|రూపాయలు|ರೂಪಾಯಿ|ரூபாய்)(?:\\s*(?:per\\s+day|daily|a\\s+day))?",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    private static final Pattern DURATION_PATTERN = Pattern.compile(
            "(?:for|duration\\s+of|about)?\\s*(\\d{1,3})\\s*(?:days|day|दिन|दिनों|ದಿನ|ದಿನಗಳು|రోజులు|நாட்கள்)",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    private static final Pattern COMPLETED_DAYS_PATTERN = Pattern.compile(
            "(?:completed|worked|finished|did|done|किया|किए|पूरे|ಮಾಡಿದೆ|ಮುಗಿಸಿದೆ|పూర్తి|చేసాను|முடித்தேன்|வேலை செய்தேன்)\\s*(\\d{1,3})\\s*(?:working\\s+days|workdays|days|day|दिन|ದಿನ|రోజులు|நாட்கள்)?|(\\d{1,3})\\s*(?:working\\s+days|workdays|days\\s+completed|days\\s+worked|दिन\\s+काम|ದಿನ\\s+ಕೆಲಸ)",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    private static final Pattern PAYMENT_AMOUNT_PATTERN = Pattern.compile(
            "(?:received|got|paid|payment\\s+of|मिले|मिला|प्राप्त|ಬಂದಿದೆ|ಸಿಕ್ಕಿದೆ|వచ్చాయి|பெற்றேன்)\\s*(?:rs\\.?|₹|inr)?\\s*(\\d{1,7})|(\\d{1,7})\\s*(?:rupees|rs\\.?|रुपये|रुपए|రూపాయలు|ರೂಪಾಯಿ|ரூபாய்)\\s*(?:received|got|paid|मिले|ಬಂದಿದೆ|వచ్చాయి|பெற்றேன்)?",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    private static final Pattern HOURS_PATTERN = Pattern.compile(
            "(\\d{1,2})\\s*(?:hours|hour|hrs|hr|घंटे|ಗಂಟೆ|గంటలు|மணி)",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    private static final Pattern EMPLOYER_PATTERN = Pattern.compile(
            "(?:employer|contractor|owner|boss|under|for\\s+mr\\.?|for\\s+ms\\.?|with)\\s+([A-Za-z][A-Za-z\\s]{1,40}?)(?:\\s+(?:for|at|on|daily|wage|with|\\.|,)|$)",
            Pattern.CASE_INSENSITIVE
    );

    public VoiceParseResponse parse(String rawText, String language, String mode) {
        String text = rawText == null ? "" : rawText.trim();
        String lower = text.toLowerCase(Locale.ROOT);
        String effectiveMode = mode != null ? mode.toUpperCase(Locale.ROOT) : "AUTO";

        String workType = extractWorkType(lower);
        boolean hasPaymentVerb = lower.contains("received") || lower.contains("got paid") || lower.contains("paid me")
                || lower.contains("मिले") || lower.contains("मिला") || lower.contains("प्राप्त")
                || lower.contains("ಬಂದಿದೆ") || lower.contains("ಸಿಕ್ಕಿದೆ")
                || lower.contains("వచ్చాయి") || lower.contains("பெற்றேன்");
        boolean hasWageCue = lower.contains("daily wage") || lower.contains("per day") || lower.contains("wage is")
                || lower.contains("मजदूरी") || lower.contains("ದಿನಗೂಲಿ") || lower.contains("కూలీ") || lower.contains("தினக்கூலி");

        BigDecimal dailyWage = (hasPaymentVerb && !hasWageCue) ? null : extractWage(text);
        Integer durationDays = extractDuration(text);
        Integer completedDays = extractCompletedDays(text);
        BigDecimal paymentAmount = (hasPaymentVerb || "PAYMENT".equals(effectiveMode)) ? extractPaymentAmount(text) : null;
        String workingHours = extractWorkingHours(text);
        String employerName = extractEmployer(text);
        String paymentTerms = extractPaymentTerms(lower);
        String paymentDate = extractPaymentDate(lower);

        String intent = detectIntent(lower, effectiveMode, workType, dailyWage, durationDays, completedDays, paymentAmount);

        String jobTitle = workType != null ? workType + " Work" : null;
        String responsibilities = null;
        if (lower.contains("wiring") || lower.contains("switch") || lower.contains("painting")
                || lower.contains("plumbing") || lower.contains("repair") || lower.contains("brick")
                || lower.contains("plaster") || lower.contains("furniture") || lower.contains("cleaning")) {
            responsibilities = text;
        }

        List<String> missingFields = new ArrayList<>();
        if ("JOB".equals(intent)) {
            if (workType == null) missingFields.add("workType");
            if (dailyWage == null) missingFields.add("dailyWage");
            if (durationDays == null) missingFields.add("expectedDuration");
            if (paymentDate == null && paymentTerms == null) missingFields.add("paymentDate");
            if (workingHours == null) missingFields.add("workingHours");
        } else if ("WORKDAY".equals(intent)) {
            if (completedDays == null) missingFields.add("completedDays");
        } else if ("PAYMENT".equals(intent)) {
            if (paymentAmount == null) missingFields.add("amount");
            if (paymentDate == null) missingFields.add("paymentDate");
        }

        return new VoiceParseResponse(
                intent,
                text,
                language != null ? language : "en-IN",
                workType,
                jobTitle,
                dailyWage,
                durationDays,
                completedDays,
                paymentAmount,
                paymentTerms,
                paymentDate,
                employerName,
                workingHours,
                responsibilities,
                missingFields,
                "Extracted using local deterministic rule-based speech parsing. Please review and confirm before saving."
        );
    }

    private String detectIntent(
            String lower,
            String mode,
            String workType,
            BigDecimal dailyWage,
            Integer durationDays,
            Integer completedDays,
            BigDecimal paymentAmount) {
        if ("JOB".equals(mode) || "WORKDAY".equals(mode) || "PAYMENT".equals(mode)) {
            return mode;
        }
        if (paymentAmount != null && dailyWage == null) {
            return "PAYMENT";
        }
        if (completedDays != null && dailyWage == null && workType == null) {
            return "WORKDAY";
        }
        if (workType != null || dailyWage != null || durationDays != null) {
            return "JOB";
        }
        if (lower.contains("received") || lower.contains("got paid") || lower.contains("paid me")
                || lower.contains("मिले") || lower.contains("मिला") || lower.contains("ಬಂದಿದೆ")
                || lower.contains("వచ్చాయి") || lower.contains("பெற்றேன்")) {
            return "PAYMENT";
        }
        if (lower.contains("working days") || lower.contains("workdays")
                || lower.contains("किया") || lower.contains("ಮಾಡಿದೆ")
                || lower.contains("పూర్తి") || lower.contains("முடித்தேன்")) {
            return "WORKDAY";
        }
        return "JOB";
    }

    private String extractWorkType(String lower) {
        for (Map.Entry<String, String> entry : WORK_TYPE_KEYWORDS.entrySet()) {
            if (lower.contains(entry.getKey())) {
                return entry.getValue();
            }
        }
        return null;
    }

    private BigDecimal extractWage(String text) {
        Matcher m = WAGE_PATTERN.matcher(text);
        if (m.find()) {
            String digits = m.group(1) != null ? m.group(1) : m.group(2);
            if (digits != null) {
                return new BigDecimal(digits);
            }
        }
        return null;
    }

    private Integer extractDuration(String text) {
        Matcher m = DURATION_PATTERN.matcher(text);
        if (m.find()) {
            return Integer.parseInt(m.group(1));
        }
        return null;
    }

    private Integer extractCompletedDays(String text) {
        Matcher m = COMPLETED_DAYS_PATTERN.matcher(text);
        if (m.find()) {
            String digits = m.group(1) != null ? m.group(1) : m.group(2);
            if (digits != null) {
                return Integer.parseInt(digits);
            }
        }
        return null;
    }

    private BigDecimal extractPaymentAmount(String text) {
        Matcher m = PAYMENT_AMOUNT_PATTERN.matcher(text);
        if (m.find()) {
            String digits = m.group(1) != null ? m.group(1) : m.group(2);
            if (digits != null) {
                return new BigDecimal(digits);
            }
        }
        return null;
    }

    private String extractWorkingHours(String text) {
        Matcher m = HOURS_PATTERN.matcher(text);
        if (m.find()) {
            return m.group(1) + " hours/day";
        }
        return null;
    }

    private String extractEmployer(String text) {
        Matcher m = EMPLOYER_PATTERN.matcher(text);
        if (m.find()) {
            return m.group(1).trim();
        }
        return null;
    }

    private String extractPaymentTerms(String lower) {
        if (lower.contains("after the work is completed") || lower.contains("after work") || lower.contains("on completion")) {
            return "After work is completed";
        }
        if (lower.contains("every week") || lower.contains("weekly")) {
            return "Weekly payment";
        }
        if (lower.contains("every day") || lower.contains("daily")) {
            return "Daily payment";
        }
        if (lower.contains("monthly") || lower.contains("end of month")) {
            return "Monthly payment";
        }
        return null;
    }

    private String extractPaymentDate(String lower) {
        if (lower.contains("today") || lower.contains("आज") || lower.contains("ಇಂದು") || lower.contains("ఈరోజు") || lower.contains("இன்று")) {
            return LocalDate.now().toString();
        }
        if (lower.contains("tomorrow") || lower.contains("कल")) {
            return LocalDate.now().plusDays(1).toString();
        }
        if (lower.contains("yesterday")) {
            return LocalDate.now().minusDays(1).toString();
        }
        return null;
    }
}
