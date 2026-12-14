package com.decisionfabric.repository

import com.decisionfabric.model.ExecutionAudit
import com.decisionfabric.model.RuleDocument
import org.springframework.data.mongodb.repository.MongoRepository

interface RuleRepository : MongoRepository<RuleDocument, String> {
    fun findByApplicationKeyOrderByRuleKeyAscVersionDesc(applicationKey: String): List<RuleDocument>
    fun findByApplicationKeyAndActiveTrueOrderByPriorityDesc(applicationKey: String): List<RuleDocument>
    fun findFirstByApplicationKeyAndRuleKeyOrderByVersionDesc(applicationKey: String, ruleKey: String): RuleDocument?
    fun findByApplicationKeyAndRuleKeyAndActiveTrue(applicationKey: String, ruleKey: String): List<RuleDocument>
}

interface ExecutionAuditRepository : MongoRepository<ExecutionAudit, String> {
    fun findTop50ByApplicationKeyOrderByExecutedAtDesc(applicationKey: String): List<ExecutionAudit>
}
