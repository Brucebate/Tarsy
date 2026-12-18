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
import java.util.Locale

/**
 * Lightweight native module wrapping Android's built-in SpeechRecognizer for real-time dictation.
 */
class TarsySpeechModule(
  private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  private val mainHandler = Handler(Looper.getMainLooper())
  private var speechRecognizer: SpeechRecognizer? = null
  private var activeSessionId = 0L
  private var pendingRetryRunnable: Runnable? = null

  override fun getName(): String = "TarsySpeech"

  private fun emitEvent(eventName: String, params: WritableMap? = null) {
    if (!reactContext.hasActiveReactInstance()) {
      return
    }
    reactContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit(eventName, params)
  }

  private fun pickBestTranscript(matches: List<String>?): String {
    if (matches.isNullOrEmpty()) {
      return ""
    }
    val tarsyMatch = matches.firstOrNull {
      it.contains("tarsy", ignoreCase = true)
    }
    return (tarsyMatch ?: matches.first()).trim()
  }

  private fun clearPendingRetry() {
    pendingRetryRunnable?.let { mainHandler.removeCallbacks(it) }
    pendingRetryRunnable = null
  }

  private fun destroyRecognizer(): Boolean {
    val hadRecognizer = speechRecognizer != null
    speechRecognizer?.let { recognizer ->
      try {
        recognizer.cancel()
        recognizer.destroy()
      } catch (_: Exception) {
      }
    }
    speechRecognizer = null
    return hadRecognizer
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
      10 -> "Too many speech requests. Wait a moment and try again."
      11 -> "Speech service disconnected. Please tap the mic again."
      12, 13 -> "Speech language is unavailable on this device."
      else -> "Speech recognition failed (code $errorCode)."
    }

  private fun isTransientStartupError(errorCode: Int): Boolean =
    errorCode == SpeechRecognizer.ERROR_CLIENT ||
      errorCode == SpeechRecognizer.ERROR_RECOGNIZER_BUSY ||
      errorCode == 11 ||
      errorCode == 12 ||
      errorCode == 13

  private fun launchRecognizerSession(
    sessionId: Long,
    languageTag: String?,
    allowRetry: Boolean,
    skipLanguageExtra: Boolean = false,
  ) {
    if (sessionId != activeSessionId) {
      return
    }

    val recognizer = SpeechRecognizer.createSpeechRecognizer(reactContext)
    var didBecomeReady = false

    recognizer.setRecognitionListener(
      object : RecognitionListener {
        override fun onReadyForSpeech(params: Bundle?) {
          if (sessionId != activeSessionId) {
            return
          }
          didBecomeReady = true
          emitEvent("TarsySpeechStart")
        }

        override fun onBeginningOfSpeech() {}

        override fun onRmsChanged(rmsdB: Float) {
          if (sessionId != activeSessionId) {
            return
          }
          val payload = Arguments.createMap().apply {
            putDouble("rms", rmsdB.toDouble())
          }
          emitEvent("TarsySpeechRms", payload)
        }

        override fun onBufferReceived(buffer: ByteArray?) {}

        override fun onEndOfSpeech() {}

        override fun onError(error: Int) {
          if (sessionId != activeSessionId) {
            return
          }

          destroyRecognizer()

          // Cold-start binder disconnects or recognizer-busy often resolve on an immediate clean retry.
          if (!didBecomeReady && allowRetry && isTransientStartupError(error)) {
            val shouldSkipLocale = error == 12 || error == 13
            val retrySessionId = ++activeSessionId
            val retryTask = Runnable {
              pendingRetryRunnable = null
              launchRecognizerSession(
                sessionId = retrySessionId,
                languageTag = languageTag,
                allowRetry = false,
                skipLanguageExtra = shouldSkipLocale,
              )
            }
            pendingRetryRunnable = retryTask
            mainHandler.postDelayed(retryTask, 180L)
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
          if (sessionId != activeSessionId) {
            return
          }
          val matches =
            results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
          val text = pickBestTranscript(matches)
          destroyRecognizer()
          val payload = Arguments.createMap().apply {
            putString("text", text)
          }
          emitEvent("TarsySpeechResult", payload)
          emitEvent("TarsySpeechEnd")
        }

        override fun onPartialResults(partialResults: Bundle?) {
          if (sessionId != activeSessionId) {
            return
          }
          val matches =
            partialResults?.getStringArrayList(
              SpeechRecognizer.RESULTS_RECOGNITION,
            )
          val text = pickBestTranscript(matches)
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

    val resolvedLocale =
      if (skipLanguageExtra) {
        null
      } else if (!languageTag.isNullOrBlank()) {
        languageTag
      } else {
        Locale.getDefault().toLanguageTag()
      }

    val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
      putExtra(
        RecognizerIntent.EXTRA_LANGUAGE_MODEL,
        RecognizerIntent.LANGUAGE_MODEL_FREE_FORM,
      )
      putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, reactContext.packageName)
      putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
      putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5)
      if (!resolvedLocale.isNullOrBlank()) {
        putExtra(RecognizerIntent.EXTRA_LANGUAGE, resolvedLocale)
      }
      putExtra(
        RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS,
        2500L,
      )
      putExtra(
        RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS,
        2000L,
      )
      putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 3000L)
    }

    speechRecognizer = recognizer
    recognizer.startListening(intent)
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

        clearPendingRetry()
        val sessionId = ++activeSessionId
        val hadActiveRecognizer = destroyRecognizer()

        if (hadActiveRecognizer) {
          val delayedStart = Runnable {
            pendingRetryRunnable = null
            try {
              launchRecognizerSession(
                sessionId = sessionId,
                languageTag = languageTag,
                allowRetry = true,
              )
              promise.resolve(null)
            } catch (e: Exception) {
              promise.reject(
                "SPEECH_START_FAILED",
                e.message ?: "Unable to start speech recognition.",
              )
            }
          }
          pendingRetryRunnable = delayedStart
          mainHandler.postDelayed(delayedStart, 80L)
        } else {
          launchRecognizerSession(
            sessionId = sessionId,
            languageTag = languageTag,
            allowRetry = true,
          )
          promise.resolve(null)
        }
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
        clearPendingRetry()
        activeSessionId++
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
      clearPendingRetry()
      activeSessionId++
      destroyRecognizer()
    }
  }
}
