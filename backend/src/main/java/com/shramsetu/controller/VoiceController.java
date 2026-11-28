package com.shramsetu.controller;

import com.shramsetu.dto.Requests.VoiceParseRequest;
import com.shramsetu.dto.Responses.VoiceParseResponse;
import com.shramsetu.service.SpeechParsingService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/voice")
public class VoiceController {

    private final SpeechParsingService speechParsingService;

    public VoiceController(SpeechParsingService speechParsingService) {
        this.speechParsingService = speechParsingService;
    }

    @PostMapping("/parse")
    public ResponseEntity<VoiceParseResponse> parseSpeech(@Valid @RequestBody VoiceParseRequest request) {
        return ResponseEntity.ok(
                speechParsingService.parse(request.text(), request.language(), request.mode())
        );
    }
}
