package com.example.backend.chat.event;

import com.example.backend.chat.dto.ChatMessageResponse;

public record ChatMessageCommittedEvent(ChatMessageResponse payload) {
}
