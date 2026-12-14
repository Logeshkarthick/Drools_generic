package com.decisionfabric.model

import jakarta.validation.Valid
import jakarta.validation.constraints.*
import org.springframework.data.annotation.Id
import org.springframework.data.mongodb.core.index.CompoundIndex
import org.springframework.data.mongodb.core.mapping.Document
import java.time.Instant

enum class DataType { STRING, NUMBER, BOOLEAN, DATE }
enum class Operator { EQ, NE, GT, GTE, LT, LTE, CONTAINS, STARTS_WITH, ENDS_WITH, IN, EXISTS }
enum class MatchType { ALL, ANY }
enum class ExecutionMode { ALL_MATCH, FIRST_MATCH }

data class ConditionConfig(
    @field:NotBlank val field: String,
    val dataType: DataType,
    val operator: Operator,
    val value: String? = null
)

data class ActionConfig(
    @field:NotBlank val targetField: String,
    val dataType: DataType = DataType.STRING,
    @field:NotNull val value: String
)

data class RuleRequest(
    @field:Pattern(regexp = "^[a-zA-Z0-9][a-zA-Z0-9_-]{1,63}$") val applicationKey: String,
    @field:Pattern(regexp = "^[a-zA-Z0-9][a-zA-Z0-9_-]{1,63}$") val ruleKey: String,
    @field:NotBlank val name: String,
    val description: String = "",
    @field:Min(-10000) @field:Max(10000) val priority: Int = 0,
    val matchType: MatchType = MatchType.ALL,
    val executionMode: ExecutionMode = ExecutionMode.ALL_MATCH,
    @field:NotEmpty val conditions: List<@Valid ConditionConfig>,
    @field:NotEmpty val actions: List<@Valid ActionConfig>
)

@Document("rules")
@CompoundIndex(name = "rule_version_idx", def = "{'applicationKey':1,'ruleKey':1,'version':-1}", unique = true)
data class RuleDocument(
    @Id val id: String? = null,
    val applicationKey: String,
    val ruleKey: String,
    val name: String,
    val description: String,
    val version: Int,
    val priority: Int,
    val matchType: MatchType,
    val executionMode: ExecutionMode,
    val conditions: List<ConditionConfig>,
    val actions: List<ActionConfig>,
    val generatedDrl: String,
    val active: Boolean = true,
    val createdAt: Instant = Instant.now()
)

data class EvaluationRequest(@field:NotEmpty val facts: Map<String, Any?>)

data class EvaluationResponse(
    val applicationKey: String,
    val outputs: Map<String, Any?>,
    val matchedRules: List<String>,
    val firedRules: Int,
    val executionId: String?
)

@Document("execution_audit")
data class ExecutionAudit(
    @Id val id: String? = null,
    val applicationKey: String,
    val input: Map<String, Any?>,
    val outputs: Map<String, Any?>,
    val matchedRules: List<String>,
    val firedRules: Int,
    val executedAt: Instant = Instant.now()
)
