package com.decisionfabric.engine

import com.decisionfabric.model.*
import org.kie.api.builder.Message
import org.kie.api.io.ResourceType
import org.kie.internal.utils.KieHelper
import org.springframework.stereotype.Component

@Component
class DrlGenerator {
    fun generate(request: RuleRequest, version: Int): String {
        validateOperators(request.conditions)
        val dollar = '$'
        val connector = if (request.matchType == MatchType.ALL) " && " else " || "
        val expression = request.conditions.joinToString(connector) { condition ->
            val expected = condition.value?.let { "\"${escape(it)}\"" } ?: "null"
            "RuleFunctions.test(${dollar}fact.getData(), \"${escape(condition.field)}\", \"${condition.dataType}\", \"${condition.operator}\", $expected)"
        }
        val actionLines = request.actions.joinToString("\n") { action ->
            "    ${dollar}fact.putOutput(\"${escape(action.targetField)}\", RuleFunctions.coerce(\"${action.dataType}\", \"${escape(action.value)}\"));"
        }
        val internalName = "${request.applicationKey}__${request.ruleKey}__v$version"
        val activation = if (request.executionMode == ExecutionMode.FIRST_MATCH) {
            "activation-group \"${escape(request.applicationKey)}-first-match\""
        } else {
            ""
        }

        return """package dynamic.rules
import com.decisionfabric.model.DynamicFact;
import com.decisionfabric.engine.RuleFunctions;
rule "${escape(internalName)}"
salience ${request.priority}
$activation
when
    ${dollar}fact : DynamicFact()
    eval($expression)
then
$actionLines
    ${dollar}fact.addMatchedRule("${escape(request.name)} [v$version]");
end
"""
    }

    fun validate(drl: String) {
        val results = KieHelper().addContent(drl, ResourceType.DRL).verify()
        if (results.hasMessages(Message.Level.ERROR)) {
            val errors = results.getMessages(Message.Level.ERROR).joinToString(" | ")
            throw IllegalArgumentException("DRL compilation failed: $errors")
        }
    }

    private fun validateOperators(conditions: List<ConditionConfig>) {
        conditions.forEach { condition ->
            if (condition.operator != Operator.EXISTS && condition.value.isNullOrBlank()) {
                throw IllegalArgumentException("Value is required for ${condition.field}")
            }
            val allowed = when (condition.dataType) {
                DataType.NUMBER, DataType.DATE -> setOf(
                    Operator.EQ, Operator.NE, Operator.GT, Operator.GTE,
                    Operator.LT, Operator.LTE, Operator.EXISTS
                )
                DataType.BOOLEAN -> setOf(Operator.EQ, Operator.NE, Operator.EXISTS)
                DataType.STRING -> Operator.entries.toSet()
            }
            if (condition.operator !in allowed) {
                throw IllegalArgumentException(
                    "Operator ${condition.operator} is not valid for ${condition.dataType}"
                )
            }
        }
    }

    private fun escape(value: String): String = value
        .replace("\\", "\\\\")
        .replace("\"", "\\\"")
        .replace("\r", " ")
        .replace("\n", " ")
}
