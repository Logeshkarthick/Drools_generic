package com.decisionfabric.engine

import com.decisionfabric.model.*
import org.junit.jupiter.api.Test
import kotlin.test.assertContains

class DrlGeneratorTest {
    @Test
    fun `generates valid generic DRL`() {
        val request = RuleRequest(
            applicationKey = "loan-app", ruleKey = "eligibility", name = "Loan eligibility",
            conditions = listOf(ConditionConfig("age", DataType.NUMBER, Operator.GTE, "21")),
            actions = listOf(ActionConfig("decision", DataType.STRING, "ELIGIBLE"))
        )
        val generator = DrlGenerator()
        val drl = generator.generate(request, 1)
        generator.validate(drl)
        assertContains(drl, "loan-app__eligibility__v1")
    }
}
