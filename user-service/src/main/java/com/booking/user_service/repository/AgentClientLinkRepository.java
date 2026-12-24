package com.booking.user_service.repository;

import com.booking.user_service.entity.AgentClientLink;
import com.booking.user_service.entity.AgentClientStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AgentClientLinkRepository extends JpaRepository<AgentClientLink, Long> {

    Optional<AgentClientLink> findByAgentIdAndClientId(Long agentId, Long clientId);

    List<AgentClientLink> findByClientId(Long clientId);

    List<AgentClientLink> findByAgentId(Long agentId);

    List<AgentClientLink> findByClientIdAndStatus(Long clientId, AgentClientStatus status);

    List<AgentClientLink> findByAgentIdAndStatus(Long agentId, AgentClientStatus status);
}
