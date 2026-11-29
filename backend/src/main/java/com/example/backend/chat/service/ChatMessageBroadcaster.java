package com.example.backend.chat.service;

import com.example.backend.chat.event.ChatMessageCommittedEvent;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class ChatMessageBroadcaster {

    private final SimpMessagingTemplate messagingTemplate;

    public ChatMessageBroadcaster(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onMessageCommitted(ChatMessageCommittedEvent event) {
        messagingTemplate.convertAndSend("/topic/rooms." + event.payload().roomId(), event.payload());
    }
}
