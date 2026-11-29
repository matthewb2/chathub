package com.example.backend.chat.service;

import com.example.backend.chat.dto.ChatMessageResponse;
import com.example.backend.chat.dto.ChatSendRequest;
import com.example.backend.chat.entity.ChatMessage;
import com.example.backend.chat.entity.ChatRoom;
import com.example.backend.chat.event.ChatMessageCommittedEvent;
import com.example.backend.chat.repository.ChatMessageRepository;
import com.example.backend.chat.repository.ChatRoomRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
public class ChatMessageWriteService {

    private final ChatRoomRepository chatRoomRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ApplicationEventPublisher eventPublisher;

    public ChatMessageWriteService(
            ChatRoomRepository chatRoomRepository,
            ChatMessageRepository chatMessageRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.chatRoomRepository = chatRoomRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public ChatMessageResponse findBySenderAndClientMsgId(Long senderId, String clientMsgId) {
        return chatMessageRepository.findBySenderIdAndClientMsgId(senderId, clientMsgId)
                .map(ChatMessageResponse::from)
                .orElse(null);
    }

    @Transactional
    public ChatMessageResponse persistNewMessage(Long senderId, ChatSendRequest request) {
        ChatMessageResponse existing = chatMessageRepository
                .findBySenderIdAndClientMsgId(senderId, request.clientMsgId())
                .map(ChatMessageResponse::from)
                .orElse(null);
        if (existing != null) {
            eventPublisher.publishEvent(new ChatMessageCommittedEvent(existing));
            return existing;
        }

        ChatRoom room = chatRoomRepository.findByIdForUpdate(request.roomId())
                .orElseThrow(() -> new IllegalArgumentException("채팅방이 없습니다."));

        long nextSeq = room.getLastSeq() + 1;
        room.updateLastSeq(nextSeq);

        ChatMessage message = new ChatMessage(
                request.roomId(),
                nextSeq,
                senderId,
                request.clientMsgId(),
                request.content(),
                request.messageType(),
                Instant.now()
        );

        ChatMessage saved = chatMessageRepository.saveAndFlush(message);
        ChatMessageResponse response = ChatMessageResponse.from(saved);
        eventPublisher.publishEvent(new ChatMessageCommittedEvent(response));
        return response;
    }
}
