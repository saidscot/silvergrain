package com.silvergrain.studio.filters

import android.graphics.SurfaceTexture
import android.opengl.GLES11Ext
import android.opengl.GLES20
import android.opengl.GLSurfaceView
import com.silvergrain.studio.core.model.EditParameters
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer
import javax.microedition.khronos.egl.EGLConfig
import javax.microedition.khronos.opengles.GL10

/**
 * High-performance OpenGL ES 2.0 OES external texture renderer.
 * - Single compiled shader program reused across all 500+ filters.
 * - All attribute & uniform locations cached once on surface creation (zero per-frame lookup).
 * - Zero heap allocations inside onDrawFrame().
 * - Pauses GPU work immediately when camera is hidden/backgrounded for battery & thermal safety.
 */
class GlCameraFilterRenderer(
    private val onSurfaceTextureReady: (SurfaceTexture) -> Unit,
    private val onGpuUnsupported: (() -> Unit)? = null
) : GLSurfaceView.Renderer {

    private var program = 0
    private var oesTextureId = 0
    private var surfaceTexture: SurfaceTexture? = null
    private val texMatrix = FloatArray(16)

    // Cached GL attribute & uniform handles (zero per-frame string lookups)
    private var aPositionLoc = -1
    private var aTexCoordLoc = -1
    private var uTexMatrixLoc = -1
    private var uExposureLoc = -1
    private var uContrastLoc = -1
    private var uSaturationLoc = -1
    private var uTempLoc = -1
    private var uTintLoc = -1
    private var uVignetteLoc = -1
    private var uMonoLoc = -1

    @Volatile
    var activeParameters: EditParameters = EditParameters()

    @Volatile
    var filterIntensity: Float = 1.0f

    @Volatile
    var isPaused: Boolean = false

    private val vertexData: FloatBuffer = ByteBuffer.allocateDirect(8 * 4)
        .order(ByteOrder.nativeOrder())
        .asFloatBuffer()
        .put(floatArrayOf(-1f, -1f, 1f, -1f, -1f, 1f, 1f, 1f))
        .apply { position(0) }

    private val texCoordData: FloatBuffer = ByteBuffer.allocateDirect(8 * 4)
        .order(ByteOrder.nativeOrder())
        .asFloatBuffer()
        .put(floatArrayOf(0f, 0f, 1f, 0f, 0f, 1f, 1f, 1f))
        .apply { position(0) }

    override fun onSurfaceCreated(gl: GL10?, config: EGLConfig?) {
        val extensions = GLES20.glGetString(GLES20.GL_EXTENSIONS).orEmpty()
        if (!extensions.contains("GL_OES_EGL_image_external")) {
            onGpuUnsupported?.invoke()
            return
        }

        val textures = IntArray(1)
        GLES20.glGenTextures(1, textures, 0)
        oesTextureId = textures[0]
        GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, oesTextureId)
        GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR)
        GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR)
        GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_CLAMP_TO_EDGE)
        GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_WRAP_T, GLES20.GL_CLAMP_TO_EDGE)

        program = compileProgram(VERTEX_SHADER, OES_FRAGMENT_SHADER)
        aPositionLoc = GLES20.glGetAttribLocation(program, "aPosition")
        aTexCoordLoc = GLES20.glGetAttribLocation(program, "aTexCoord")
        uTexMatrixLoc = GLES20.glGetUniformLocation(program, "uTexMatrix")
        uExposureLoc = GLES20.glGetUniformLocation(program, "uExposure")
        uContrastLoc = GLES20.glGetUniformLocation(program, "uContrast")
        uSaturationLoc = GLES20.glGetUniformLocation(program, "uSaturation")
        uTempLoc = GLES20.glGetUniformLocation(program, "uTemp")
        uTintLoc = GLES20.glGetUniformLocation(program, "uTint")
        uVignetteLoc = GLES20.glGetUniformLocation(program, "uVignette")
        uMonoLoc = GLES20.glGetUniformLocation(program, "uMono")

        surfaceTexture = SurfaceTexture(oesTextureId).also { onSurfaceTextureReady(it) }
    }

    override fun onSurfaceChanged(gl: GL10?, width: Int, height: Int) {
        GLES20.glViewport(0, 0, width, height)
    }

    override fun onDrawFrame(gl: GL10?) {
        if (isPaused || program == 0) return
        val st = surfaceTexture ?: return
        st.updateTexImage()
        st.getTransformMatrix(texMatrix)

        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT)
        GLES20.glUseProgram(program)

        GLES20.glEnableVertexAttribArray(aPositionLoc)
        GLES20.glVertexAttribPointer(aPositionLoc, 2, GLES20.GL_FLOAT, false, 0, vertexData)
        GLES20.glEnableVertexAttribArray(aTexCoordLoc)
        GLES20.glVertexAttribPointer(aTexCoordLoc, 2, GLES20.GL_FLOAT, false, 0, texCoordData)

        GLES20.glUniformMatrix4fv(uTexMatrixLoc, 1, false, texMatrix, 0)

        val p = activeParameters
        val t = filterIntensity.coerceIn(0f, 1f)
        GLES20.glUniform1f(uExposureLoc, p.exposureEv * t)
        GLES20.glUniform1f(uContrastLoc, (p.contrast / 100f) * t)
        GLES20.glUniform1f(uSaturationLoc, (p.saturation / 100f) * t)
        GLES20.glUniform1f(uTempLoc, (p.temperature / 100f) * t)
        GLES20.glUniform1f(uTintLoc, (p.tint / 100f) * t)
        GLES20.glUniform1f(uVignetteLoc, (p.vignette / 100f) * t)
        GLES20.glUniform1f(uMonoLoc, if (p.monochrome) t else 0f)

        GLES20.glActiveTexture(GLES20.GL_TEXTURE0)
        GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, oesTextureId)
        GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4)
    }

    fun release() {
        isPaused = true
        surfaceTexture?.release()
        surfaceTexture = null
        if (program != 0) {
            GLES20.glDeleteProgram(program)
            program = 0
        }
        if (oesTextureId != 0) {
            GLES20.glDeleteTextures(1, intArrayOf(oesTextureId), 0)
            oesTextureId = 0
        }
    }

    private fun compileProgram(vsSrc: String, fsSrc: String): Int {
        val vs = GLES20.glCreateShader(GLES20.GL_VERTEX_SHADER).also {
            GLES20.glShaderSource(it, vsSrc)
            GLES20.glCompileShader(it)
        }
        val fs = GLES20.glCreateShader(GLES20.GL_FRAGMENT_SHADER).also {
            GLES20.glShaderSource(it, fsSrc)
            GLES20.glCompileShader(it)
        }
        val prog = GLES20.glCreateProgram().also {
            GLES20.glAttachShader(it, vs)
            GLES20.glAttachShader(it, fs)
            GLES20.glLinkProgram(it)
        }
        GLES20.glDeleteShader(vs)
        GLES20.glDeleteShader(fs)
        return prog
    }

    companion object {
        private const val VERTEX_SHADER = """
            attribute vec4 aPosition;
            attribute vec4 aTexCoord;
            uniform mat4 uTexMatrix;
            varying vec2 vTexCoord;
            void main() {
                gl_Position = aPosition;
                vTexCoord = (uTexMatrix * aTexCoord).xy;
            }
        """

        private const val OES_FRAGMENT_SHADER = """
            #extension GL_OES_EGL_image_external : require
            precision mediump float;
            uniform samplerExternalOES sTexture;
            uniform float uExposure;
            uniform float uContrast;
            uniform float uSaturation;
            uniform float uTemp;
            uniform float uTint;
            uniform float uVignette;
            uniform float uMono;
            varying vec2 vTexCoord;
            void main() {
                vec3 color = texture2D(sTexture, vTexCoord).rgb;
                color *= pow(2.0, uExposure);
                color = (color - 0.5) * (1.0 + uContrast * 0.75) + 0.5;
                color.r += uTemp * 0.16;
                color.b -= uTemp * 0.16;
                color.g -= uTint * 0.10;
                float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
                color = mix(vec3(luma), color, clamp(1.0 + uSaturation, 0.0, 2.0));
                color = mix(color, vec3(luma), uMono);
                float dist = length(vTexCoord - 0.5);
                if (uVignette < 0.0) {
                    float vig = smoothstep(0.32, 0.85, dist);
                    color *= mix(1.0, 1.0 + uVignette * 0.85, vig);
                }
                gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
            }
        """
    }
}
