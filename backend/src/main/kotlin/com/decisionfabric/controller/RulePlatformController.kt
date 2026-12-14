package com.decisionfabric.controller

import com.decisionfabric.model.EvaluationRequest
import com.decisionfabric.model.RuleRequest
import com.decisionfabric.service.RulePlatformService
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api")
class RulePlatformController(private val service: RulePlatformService) {
    @GetMapping("/rules") fun rules(@RequestParam(required = false) applicationKey: String?) = service.list(applicationKey)

    @PostMapping("/rules")
    @ResponseStatus(HttpStatus.CREATED)
    fun create(@Valid @RequestBody request: RuleRequest) = service.save(request)

    @PatchMapping("/rules/{id}/status")
    fun status(@PathVariable id: String, @RequestParam active: Boolean) = service.setStatus(id, active)

    @PostMapping("/evaluations/{applicationKey}")
    fun evaluate(@PathVariable applicationKey: String, @Valid @RequestBody request: EvaluationRequest) =
        service.evaluate(applicationKey, request)

    @GetMapping("/executions")
    fun executions(@RequestParam applicationKey: String) = service.executions(applicationKey)
}
