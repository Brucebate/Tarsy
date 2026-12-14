package com.tarsy.app

import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule

/**
 * Lightweight native module wrapping Android's built-in SpeechRecognizer for real-time dictation.
 */
class TarsySpeechModule(
  private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  private val mainHandler = Handler(Looper.getMainLooper())
  private var speechRecognizer: SpeechRecognizer? = null
  private var isDestroying = false

  override fun getName(): String = "TarsySpeech"

  private fun emitEvent(eventName: String, params: WritableMap? = null) {
    if (!reactContext.hasActiveReactInstance()) {
      return
    }
    reactContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit(eventName, params)
  }

  private fun destroyRecognizer() {
    speechRecognizer?.let { recognizer ->
      try {
        recognizer.cancel()
        recognizer.destroy()
      } catch (_: Exception) {
      }
    }
    speechRecognizer = null
  }

  private fun mapErrorMessage(errorCode: Int): String =
    when (errorCode) {
      SpeechRecognizer.ERROR_AUDIO -> "Microphone audio error."
      SpeechRecognizer.ERROR_CLIENT -> "Speech recognition cancelled."
      SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ->
        "Microphone permission is required."
      SpeechRecognizer.ERROR_NETWORK,
      SpeechRecognizer.ERROR_NETWORK_TIMEOUT ->
        "Network error during speech recognition."
      SpeechRecognizer.ERROR_NO_MATCH -> "Didn't catch that. Try speaking again."
      SpeechRecognizer.ERROR_RECOGNIZER_BUSY ->
        "Speech recognizer is busy. Please try again."
      SpeechRecognizer.ERROR_SERVER -> "Speech recognition service error."
      SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "No speech detected."
      else -> "Speech recognition failed."
    }

  @ReactMethod
  fun isAvailable(promise: Promise) {
    mainHandler.post {
      try {
        promise.resolve(SpeechRecognizer.isRecognitionAvailable(reactContext))
      } catch (e: Exception) {
        promise.resolve(false)
      }
    }
  }

  @ReactMethod
  fun startListening(languageTag: String?, promise: Promise) {
    mainHandler.post {
      try {
        if (!SpeechRecognizer.isRecognitionAvailable(reactContext)) {
          promise.reject(
            "SPEECH_UNAVAILABLE",
            "Speech recognition is not available on this device.",
          )
          return@post
        }

        destroyRecognizer()
        isDestroying = false

        val recognizer = SpeechRecognizer.createSpeechRecognizer(reactContext)
        recognizer.setRecognitionListener(
          object : RecognitionListener {
            override fun onReadyForSpeech(params: Bundle?) {
              emitEvent("TarsySpeechStart")
            }

            override fun onBeginningOfSpeech() {}

            override fun onRmsChanged(rmsdB: Float) {
              val payload = Arguments.createMap().apply {
                putDouble("rms", rmsdB.toDouble())
              }
              emitEvent("TarsySpeechRms", payload)
            }

            override fun onBufferReceived(buffer: ByteArray?) {}

            override fun onEndOfSpeech() {}

            override fun onError(error: Int) {
              if (isDestroying) {
                return
              }
              val payload = Arguments.createMap().apply {
                putInt("code", error)
                putString("message", mapErrorMessage(error))
              }
              emitEvent("TarsySpeechError", payload)
              emitEvent("TarsySpeechEnd")
            }

            override fun onResults(results: Bundle?) {
              val matches =
                results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
              val text = matches?.firstOrNull()?.trim().orEmpty()
              val payload = Arguments.createMap().apply {
                putString("text", text)
              }
              emitEvent("TarsySpeechResult", payload)
              emitEvent("TarsySpeechEnd")
            }

            override fun onPartialResults(partialResults: Bundle?) {
              val matches =
                partialResults?.getStringArrayList(
                  SpeechRecognizer.RESULTS_RECOGNITION,
                )
              val text = matches?.firstOrNull()?.trim().orEmpty()
              if (text.isNotEmpty()) {
                val payload = Arguments.createMap().apply {
                  putString("text", text)
                }
                emitEvent("TarsySpeechPartialResult", payload)
              }
            }

            override fun onEvent(eventType: Int, params: Bundle?) {}
          },
        )

        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
          putExtra(
            RecognizerIntent.EXTRA_LANGUAGE_MODEL,
            RecognizerIntent.LANGUAGE_MODEL_FREE_FORM,
          )
          putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
          putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
          if (!languageTag.isNullOrBlank()) {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, languageTag)
          }
        }

        speechRecognizer = recognizer
        recognizer.startListening(intent)
        promise.resolve(null)
      } catch (e: Exception) {
        promise.reject(
          "SPEECH_START_FAILED",
          e.message ?: "Unable to start speech recognition.",
        )
      }
    }
  }

  @ReactMethod
  fun stopListening(promise: Promise) {
    mainHandler.post {
      try {
        speechRecognizer?.stopListening()
        promise.resolve(null)
      } catch (e: Exception) {
        promise.reject(
          "SPEECH_STOP_FAILED",
          e.message ?: "Unable to stop speech recognition.",
        )
      }
    }
  }

  @ReactMethod
  fun cancelListening(promise: Promise) {
    mainHandler.post {
      try {
        isDestroying = true
        destroyRecognizer()
        emitEvent("TarsySpeechEnd")
        promise.resolve(null)
      } catch (e: Exception) {
        promise.reject(
          "SPEECH_CANCEL_FAILED",
          e.message ?: "Unable to cancel speech recognition.",
        )
      }
    }
  }

  @ReactMethod
  fun addListener(_eventName: String) {
    // Required for NativeEventEmitter listener registration.
  }

  @ReactMethod
  fun removeListeners(_count: Int) {
    // Required for NativeEventEmitter listener cleanup.
  }

  override fun invalidate() {
    super.invalidate()
    mainHandler.post {
      isDestroying = true
      destroyRecognizer()
    }
  }
}
