package com.example.backend.chat.dto;

import com.example.backend.chat.entity.ChatMessage;

import java.time.Instant;

public record ChatMessageResponse(
        Long id,
        Long roomId,
        long seq,
        Long senderId,
        String clientMsgId,
        String content,
        String messageType,
        Instant createdAt
) {
    public static ChatMessageResponse from(ChatMessage message) {
        return new ChatMessageResponse(
                message.getId(),
                message.getRoomId(),
                message.getSeq(),
                message.getSenderId(),
                message.getClientMsgId(),
                message.getContent(),
                message.getMessageType(),
                message.getCreatedAt()
        );
    }
}
