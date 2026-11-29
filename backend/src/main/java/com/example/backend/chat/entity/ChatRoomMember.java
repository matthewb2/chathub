package com.example.backend.chat.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.Instant;

@Entity
@Table(
        name = "chat_room_members",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_chat_room_members_room_user", columnNames = {"room_id", "user_id"})
        }
)
public class ChatRoomMember {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "room_id", nullable = false)
    private Long roomId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "last_read_seq", nullable = false)
    private long lastReadSeq = 0L;

    @Column(name = "joined_at", nullable = false, updatable = false)
    private Instant joinedAt = Instant.now();

    protected ChatRoomMember() {
    }

    public ChatRoomMember(Long roomId, Long userId) {
        this.roomId = roomId;
        this.userId = userId;
        this.joinedAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Long getRoomId() {
        return roomId;
    }

    public Long getUserId() {
        return userId;
    }

    public long getLastReadSeq() {
        return lastReadSeq;
    }

    public Instant getJoinedAt() {
        return joinedAt;
    }

    public void updateLastReadSeq(long lastReadSeq) {
        if (lastReadSeq > this.lastReadSeq) {
            this.lastReadSeq = lastReadSeq;
        }
    }
}
