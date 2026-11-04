package com.aronalvarenga.rtts.modules.traininginstitute.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface InstituteSessionRepository extends JpaRepository<InstituteSession, UUID> {

    @Query("SELECT DISTINCT s FROM InstituteSession s " +
           "JOIN FETCH s.training t " +
           "LEFT JOIN FETCH s.materials " +
           "WHERE t.trainingInstituteProfileId = :instituteProfileId " +
           "ORDER BY s.sessionDate DESC, s.startTime DESC")
    List<InstituteSession> findAllByInstituteProfileId(@Param("instituteProfileId") UUID instituteProfileId);

    @Query("SELECT COALESCE(MAX(s.sessionNumber), 0) FROM InstituteSession s " +
           "JOIN s.training t " +
           "WHERE t.trainingInstituteProfileId = :instituteProfileId")
    int findMaxSessionNumberByInstituteProfileId(@Param("instituteProfileId") UUID instituteProfileId);

    @Query("SELECT DISTINCT s FROM InstituteSession s " +
           "JOIN FETCH s.training t " +
           "LEFT JOIN FETCH s.materials " +
           "WHERE s.id = :sessionId AND t.trainingInstituteProfileId = :instituteProfileId")
    Optional<InstituteSession> findByIdAndInstituteProfileId(
        @Param("sessionId") UUID sessionId,
        @Param("instituteProfileId") UUID instituteProfileId
    );

    List<InstituteSession> findByTrainingIdOrderBySessionDateAscStartTimeAsc(UUID trainingId);

    @Query("SELECT DISTINCT s FROM InstituteSession s " +
           "JOIN FETCH s.training t " +
           "LEFT JOIN FETCH s.materials " +
           "WHERE s.trainingId IN :trainingIds AND s.status <> 'DRAFT' " +
           "ORDER BY s.sessionDate DESC, s.startTime DESC")
    List<InstituteSession> findAllPublishedByTrainingIdIn(@Param("trainingIds") List<UUID> trainingIds);
}

