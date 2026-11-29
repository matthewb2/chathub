package com.example.backend.chat.controller;

import com.example.backend.chat.dto.ChatMessageResponse;
import com.example.backend.chat.dto.ChatSendRequest;
import com.example.backend.chat.service.ChatMessageService;
import jakarta.validation.Valid;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
public class ChatStompController {

    private final ChatMessageService chatMessageService;

    public ChatStompController(ChatMessageService chatMessageService) {
        this.chatMessageService = chatMessageService;
    }

    @MessageMapping("/chat.send")
    public void handleSend(@Payload @Valid ChatSendRequest request, Principal principal) {
        if (principal == null || principal.getName() == null || principal.getName().isBlank()) {
            throw new IllegalArgumentException("인증된 STOMP 사용자 정보가 없습니다.");
        }
        if (request == null || request.roomId() == null || request.clientMsgId() == null || request.clientMsgId().isBlank()
                || request.content() == null || request.content().isBlank()) {
            throw new IllegalArgumentException("roomId, clientMsgId, content는 필수입니다.");
        }

        Long senderId = parseUserId(principal.getName());
        chatMessageService.saveAndPublish(senderId, request);
    }

    private Long parseUserId(String principalName) {
        try {
            return Long.parseLong(principalName);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("유효하지 않은 사용자 식별자입니다: " + principalName, e);
        }
    }
}
