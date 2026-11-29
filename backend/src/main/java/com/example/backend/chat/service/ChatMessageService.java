package com.example.backend.chat.service;

import com.example.backend.chat.dto.ChatMessageResponse;
import com.example.backend.chat.dto.ChatSendRequest;
import com.example.backend.chat.event.ChatMessageCommittedEvent;
import com.example.backend.chat.repository.ChatMessageRepository;
import com.example.backend.chat.repository.ChatRoomMemberRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ChatMessageService {

    private final ChatRoomMemberRepository chatRoomMemberRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ChatMessageWriteService chatMessageWriteService;
    private final ApplicationEventPublisher eventPublisher;

    public ChatMessageService(
            ChatRoomMemberRepository chatRoomMemberRepository,
            ChatMessageRepository chatMessageRepository,
            ChatMessageWriteService chatMessageWriteService,
            ApplicationEventPublisher eventPublisher
    ) {
        this.chatRoomMemberRepository = chatRoomMemberRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.chatMessageWriteService = chatMessageWriteService;
        this.eventPublisher = eventPublisher;
    }

    public ChatMessageResponse saveAndPublish(Long senderId, ChatSendRequest request) {
        if (!chatRoomMemberRepository.existsByRoomIdAndUserId(request.roomId(), senderId)) {
            throw new IllegalArgumentException("채팅방 참여자가 아닙니다.");
        }

        ChatMessageResponse existing = chatMessageWriteService.findBySenderAndClientMsgId(senderId, request.clientMsgId());
        if (existing != null) {
            eventPublisher.publishEvent(new ChatMessageCommittedEvent(existing));
            return existing;
        }

        try {
            return chatMessageWriteService.persistNewMessage(senderId, request);
        } catch (DataIntegrityViolationException e) {
            ChatMessageResponse committed = chatMessageWriteService.findBySenderAndClientMsgId(senderId, request.clientMsgId());
            if (committed != null) {
                eventPublisher.publishEvent(new ChatMessageCommittedEvent(committed));
                return committed;
            }
            throw e;
        }
    }

    @Transactional(readOnly = true)
    public List<ChatMessageResponse> getMessagesAfterSeq(Long roomId, long afterSeq, int limit) {
        int safeLimit = Math.min(Math.max(limit, 1), 200);
        return chatMessageRepository.findByRoomIdAndSeqGreaterThanOrderBySeqAsc(
                        roomId,
                        Math.max(afterSeq, 0),
                        PageRequest.of(0, safeLimit)
                )
                .stream()
                .map(ChatMessageResponse::from)
                .toList();
    }
}
