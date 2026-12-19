package expo.modules.earbudnative

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import kotlin.math.*
import kotlin.random.Random

internal object StudioAudio {
    private var worker: Thread? = null

    @Synchronized fun stop() {
        worker?.interrupt()
        worker = null
    }

    @Synchronized fun play(mode: String): Boolean {
        stop()
        if (mode !in listOf("Left","Right","Pan","Mono","Phase","Bass","Sweep","Pulse","White","Brown","Rain","Ocean")) return false
        val rate = 44100
        val ambient = mode in listOf("White","Brown","Rain","Ocean")
        val duration = if (ambient) 1800 else if (mode == "Sweep") 8 else 3
        val track = try {
            AudioTrack.Builder()
                .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).build())
                .setAudioFormat(AudioFormat.Builder().setSampleRate(rate)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_STEREO).setEncoding(AudioFormat.ENCODING_PCM_16BIT).build())
                .setBufferSizeInBytes(maxOf(8192, AudioTrack.getMinBufferSize(rate, AudioFormat.CHANNEL_OUT_STEREO, AudioFormat.ENCODING_PCM_16BIT)))
                .setTransferMode(AudioTrack.MODE_STREAM).build()
        } catch (_: Exception) { return false }
        worker = Thread {
            try {
                track.play()
                val buf = ShortArray(1024)
                var phase = 0.0
                var filtered = 0.0
                var frame = 0
                while (!Thread.currentThread().isInterrupted && frame < duration * rate) {
                    for (i in 0 until 512) {
                        val t = frame++.toDouble() / rate
                        val hz = when (mode) {
                            "Sweep" -> 60 * 200.0.pow(t / duration)
                            "Bass" -> 75.0
                            else -> 440.0
                        }
                        phase += 2 * PI * hz / rate
                        val noise = Random.nextDouble(-1.0,1.0)
                        filtered = filtered * 0.98 + noise * 0.13
                        val value = when (mode) {
                            "Brown" -> filtered
                            "Ocean" -> filtered * (0.6 + 0.4 * sin(t))
                            "Rain" -> noise * (0.3 + abs(filtered))
                            "White" -> noise
                            "Pulse" -> sin(phase) * max(0.0,1 - (t % 1.0)*8)
                            else -> sin(phase)
                        }
                        val fade = minOf(1.0,t*30,(duration-t)*30).coerceAtLeast(0.0)
                        val sample = value.coerceIn(-1.0,1.0) * fade * 1200
                        val pan = when(mode) {
                            "Left" -> 0.0
                            "Right" -> 1.0
                            "Pan" -> t / duration
                            else -> 0.5
                        }
                        buf[2*i] = (sample * min(1.0,2*(1-pan))).toInt().toShort()
                        buf[2*i+1] = (sample * min(1.0,2*pan) * (if (mode=="Phase") -1 else 1)).toInt().toShort()
                    }
                    if (track.write(buf,0,buf.size) < 0) break
                }
                if (!Thread.currentThread().isInterrupted) track.stop()
            } catch (_: IllegalStateException) {
                // The output route disappeared.
            } finally {
                track.release()
            }
        }.also { it.start() }
        return true
    }
}
