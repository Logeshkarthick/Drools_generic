package com.decisionfabric.model

class DynamicFact(private val inputData: Map<String, Any?>) {
    private val outputData: MutableMap<String, Any?> = linkedMapOf()
    private val matchedRuleNames: MutableList<String> = mutableListOf()

    fun getData(): Map<String, Any?> = inputData
    fun getOutputs(): Map<String, Any?> = outputData
    fun getMatchedRules(): List<String> = matchedRuleNames
    fun putOutput(field: String, value: Any?) { outputData[field] = value }
    fun addMatchedRule(ruleName: String) { matchedRuleNames.add(ruleName) }
}
