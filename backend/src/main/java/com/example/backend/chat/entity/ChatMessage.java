package com.example.backend.chat.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.Instant;

@Entity
@Table(
        name = "chat_messages",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_chat_messages_room_seq", columnNames = {"room_id", "seq"}),
                @UniqueConstraint(name = "uk_chat_messages_sender_client_msg", columnNames = {"sender_id", "client_msg_id"})
        },
        indexes = {
                @Index(name = "idx_chat_messages_room_seq_desc", columnList = "room_id, seq DESC")
        }
)
public class ChatMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "room_id", nullable = false)
    private Long roomId;

    @Column(nullable = false)
    private long seq;

    @Column(name = "sender_id", nullable = false)
    private Long senderId;

    @Column(name = "client_msg_id", nullable = false, length = 64)
    private String clientMsgId;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "message_type", nullable = false, length = 32)
    private String messageType = "TEXT";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    protected ChatMessage() {
    }

    public ChatMessage(Long roomId, long seq, Long senderId, String clientMsgId, String content, String messageType, Instant createdAt) {
        this.roomId = roomId;
        this.seq = seq;
        this.senderId = senderId;
        this.clientMsgId = clientMsgId;
        this.content = content;
        this.messageType = (messageType == null || messageType.isBlank()) ? "TEXT" : messageType;
        this.createdAt = createdAt != null ? createdAt : Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Long getRoomId() {
        return roomId;
    }

    public long getSeq() {
        return seq;
    }

    public Long getSenderId() {
        return senderId;
    }

    public String getClientMsgId() {
        return clientMsgId;
    }

    public String getContent() {
        return content;
    }

    public String getMessageType() {
        return messageType;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
