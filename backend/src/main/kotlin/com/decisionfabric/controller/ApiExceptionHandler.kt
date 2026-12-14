package com.decisionfabric.controller

import org.springframework.http.HttpStatus
import org.springframework.web.bind.MethodArgumentNotValidException
import org.springframework.web.bind.annotation.*
import java.time.Instant
import java.util.NoSuchElementException

@RestControllerAdvice
class ApiExceptionHandler {
    @ExceptionHandler(IllegalArgumentException::class, MethodArgumentNotValidException::class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    fun badRequest(ex: Exception) = error(400, ex.message ?: "Invalid request")

    @ExceptionHandler(NoSuchElementException::class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    fun notFound(ex: Exception) = error(404, ex.message ?: "Not found")

    @ExceptionHandler(Exception::class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    fun serverError(ex: Exception) = error(500, ex.message ?: "Unexpected server error")

    private fun error(status: Int, message: String) = mapOf("timestamp" to Instant.now(), "status" to status, "error" to message)
}
