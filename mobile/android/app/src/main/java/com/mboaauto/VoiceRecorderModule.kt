package com.mboaauto

import android.media.MediaRecorder
import android.os.Build
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File

class VoiceRecorderModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private var recorder: MediaRecorder? = null
    private var outputPath: String? = null

    override fun getName(): String = "VoiceRecorder"

    @ReactMethod
    fun startRecording(promise: Promise) {
        try {
            stopInternal()
            val file = File(reactContext.cacheDir, "constat_voice_${System.currentTimeMillis()}.m4a")
            outputPath = file.absolutePath

            val mediaRecorder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                MediaRecorder(reactContext)
            } else {
                @Suppress("DEPRECATION")
                MediaRecorder()
            }

            mediaRecorder.apply {
                setAudioSource(MediaRecorder.AudioSource.MIC)
                setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
                setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
                setAudioEncodingBitRate(96000)
                setAudioSamplingRate(44100)
                setOutputFile(outputPath)
                prepare()
                start()
            }

            recorder = mediaRecorder
            promise.resolve(outputPath)
        } catch (e: Exception) {
            stopInternal()
            promise.reject("VOICE_REC_START_ERR", e.message, e)
        }
    }

    @ReactMethod
    fun stopRecording(promise: Promise) {
        try {
            val path = outputPath
            stopInternal()
            if (path != null && File(path).exists()) {
                promise.resolve("file://$path")
            } else {
                promise.reject("VOICE_REC_NO_FILE", "Aucun fichier audio enregistré.")
            }
        } catch (e: Exception) {
            promise.reject("VOICE_REC_STOP_ERR", e.message, e)
        }
    }

    private fun stopInternal() {
        try {
            recorder?.stop()
        } catch (_: Exception) {
        }
        try {
            recorder?.release()
        } catch (_: Exception) {
        }
        recorder = null
    }
}
