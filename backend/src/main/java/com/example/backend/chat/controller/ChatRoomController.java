package com.example.backend.chat.controller;

import com.example.backend.chat.dto.ChatRoomResponse;
import com.example.backend.chat.dto.CreateChatRoomRequest;
import com.example.backend.chat.entity.ChatRoom;
import com.example.backend.chat.entity.ChatRoomMember;
import com.example.backend.chat.repository.ChatRoomMemberRepository;
import com.example.backend.chat.repository.ChatRoomRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/rooms")
public class ChatRoomController {

    private final ChatRoomRepository chatRoomRepository;
    private final ChatRoomMemberRepository chatRoomMemberRepository;

    public ChatRoomController(ChatRoomRepository chatRoomRepository, ChatRoomMemberRepository chatRoomMemberRepository) {
        this.chatRoomRepository = chatRoomRepository;
        this.chatRoomMemberRepository = chatRoomMemberRepository;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ChatRoomResponse createRoom(@RequestBody @Valid CreateChatRoomRequest request) {
        ChatRoom room = chatRoomRepository.save(new ChatRoom(request.name()));
        return ChatRoomResponse.from(room);
    }

    @PostMapping("/{roomId}/members")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void joinRoom(@PathVariable Long roomId, @RequestParam("userId") Long userId) {
        if (!chatRoomRepository.existsById(roomId)) {
            throw new IllegalArgumentException("채팅방이 없습니다.");
        }
        if (chatRoomMemberRepository.existsByRoomIdAndUserId(roomId, userId)) {
            return;
        }
        chatRoomMemberRepository.save(new ChatRoomMember(roomId, userId));
    }
}
