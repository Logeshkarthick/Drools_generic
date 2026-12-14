package com.decisionfabric

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication

@SpringBootApplication
class RulePlatformApplication

fun main(args: Array<String>) {
    runApplication<RulePlatformApplication>(*args)
}