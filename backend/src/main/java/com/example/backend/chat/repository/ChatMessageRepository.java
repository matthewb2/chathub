package com.example.backend.chat.repository;

import com.example.backend.chat.entity.ChatMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    Optional<ChatMessage> findBySenderIdAndClientMsgId(Long senderId, String clientMsgId);

    List<ChatMessage> findByRoomIdAndSeqGreaterThanOrderBySeqAsc(Long roomId, long afterSeq, Pageable pageable);
}
