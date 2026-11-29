package com.example.backend.chat.dto;

import com.example.backend.chat.entity.ChatRoom;

import java.time.Instant;

public record ChatRoomResponse(
        Long id,
        String name,
        long lastSeq,
        Instant createdAt
) {
    public static ChatRoomResponse from(ChatRoom room) {
        return new ChatRoomResponse(room.getId(), room.getName(), room.getLastSeq(), room.getCreatedAt());
    }
}
