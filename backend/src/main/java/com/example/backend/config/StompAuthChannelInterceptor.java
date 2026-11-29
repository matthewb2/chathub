package com.example.backend.config;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Component
public class StompAuthChannelInterceptor implements ChannelInterceptor {

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() != StompCommand.CONNECT) {
            return message;
        }

        if (accessor.getUser() != null) {
            return message;
        }

        String userId = firstNativeHeader(accessor, "X-User-Id");
        if (!StringUtils.hasText(userId)) {
            userId = firstNativeHeader(accessor, "userId");
        }

        if (StringUtils.hasText(userId)) {
            accessor.setUser(new StompPrincipal(userId.trim()));
        }

        return message;
    }

    private String firstNativeHeader(StompHeaderAccessor accessor, String headerName) {
        String value = accessor.getFirstNativeHeader(headerName);
        return StringUtils.hasText(value) ? value : null;
    }
}
