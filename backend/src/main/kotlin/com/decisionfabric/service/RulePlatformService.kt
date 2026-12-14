package com.decisionfabric.service

import com.decisionfabric.engine.DrlGenerator
import com.decisionfabric.model.*
import com.decisionfabric.repository.ExecutionAuditRepository
import com.decisionfabric.repository.RuleRepository
import org.kie.api.builder.Message
import org.kie.api.event.rule.AfterMatchFiredEvent
import org.kie.api.event.rule.DefaultAgendaEventListener
import org.kie.api.io.ResourceType
import org.kie.internal.utils.KieHelper
import org.springframework.stereotype.Service

@Service
class RulePlatformService(
    private val rules: RuleRepository,
    private val audits: ExecutionAuditRepository,
    private val generator: DrlGenerator
) {
    fun save(request: RuleRequest): RuleDocument {
        val latest = rules.findFirstByApplicationKeyAndRuleKeyOrderByVersionDesc(request.applicationKey, request.ruleKey)
        val version = (latest?.version ?: 0) + 1
        val drl = generator.generate(request, version)
        generator.validate(drl)

        val previousActive = rules.findByApplicationKeyAndRuleKeyAndActiveTrue(request.applicationKey, request.ruleKey)
        if (previousActive.isNotEmpty()) rules.saveAll(previousActive.map { it.copy(active = false) })

        return rules.save(RuleDocument(
            applicationKey = request.applicationKey,
            ruleKey = request.ruleKey,
            name = request.name,
            description = request.description,
            version = version,
            priority = request.priority,
            matchType = request.matchType,
            executionMode = request.executionMode,
            conditions = request.conditions,
            actions = request.actions,
            generatedDrl = drl
        ))
    }

    fun list(applicationKey: String?): List<RuleDocument> =
        if (applicationKey.isNullOrBlank()) rules.findAll() else rules.findByApplicationKeyOrderByRuleKeyAscVersionDesc(applicationKey)

    fun setStatus(id: String, active: Boolean): RuleDocument {
        val rule = rules.findById(id).orElseThrow { NoSuchElementException("Rule not found: $id") }
        if (active) {
            val current = rules.findByApplicationKeyAndRuleKeyAndActiveTrue(rule.applicationKey, rule.ruleKey)
            if (current.isNotEmpty()) rules.saveAll(current.map { it.copy(active = false) })
        }
        return rules.save(rule.copy(active = active))
    }

    fun evaluate(applicationKey: String, request: EvaluationRequest): EvaluationResponse {
        val activeRules = rules.findByApplicationKeyAndActiveTrueOrderByPriorityDesc(applicationKey)
        if (activeRules.isEmpty()) throw NoSuchElementException("No active rules found for application: $applicationKey")

        val helper = KieHelper()
        activeRules.forEach { helper.addContent(it.generatedDrl, ResourceType.DRL) }
        val verification = helper.verify()
        if (verification.hasMessages(Message.Level.ERROR))
            throw IllegalArgumentException("Active rule compilation failed: ${verification.getMessages(Message.Level.ERROR).joinToString(" | ")}")

        val fact = DynamicFact(request.facts)
        val session = helper.build().newKieSession()
        val firedNames = mutableListOf<String>()
        session.addEventListener(object : DefaultAgendaEventListener() {
            override fun afterMatchFired(event: AfterMatchFiredEvent) { firedNames += event.match.rule.name }
        })
        return try {
            session.insert(fact)
            val count = session.fireAllRules()
            val audit = audits.save(ExecutionAudit(
                applicationKey = applicationKey,
                input = request.facts,
                outputs = fact.getOutputs(),
                matchedRules = fact.getMatchedRules(),
                firedRules = count
            ))
            EvaluationResponse(applicationKey, fact.getOutputs(), fact.getMatchedRules(), count, audit.id)
        } finally { session.dispose() }
    }

    fun executions(applicationKey: String) = audits.findTop50ByApplicationKeyOrderByExecutedAtDesc(applicationKey)
}
