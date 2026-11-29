package com.example.backend.chat.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ChatSendRequest(
        @NotNull Long roomId,
        @NotBlank @Size(max = 64) String clientMsgId,
        @NotBlank @Size(max = 4000) String content,
        @Size(max = 32) String messageType
) {
}
