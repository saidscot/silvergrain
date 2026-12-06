package com.silvergrain.studio.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * Minimalist geometric optical-aperture brand mark matching Silvergrain's adaptive launcher icon.
 */
@Composable
fun SilvergrainLogoMark(
    modifier: Modifier = Modifier,
    size: Dp = 32.dp,
    ringColor: Color = Color(0xFFDDE3DE),
    accentColor: Color = Color(0xFF78947D),
    coreColor: Color = Color(0xFFF1F3EE)
) {
    Canvas(modifier = modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        val cx = w / 2f
        val cy = h / 2f
        val r = minOf(w, h) / 2f

        // Outer silver barrel ring
        drawCircle(
            color = ringColor,
            radius = r * 0.88f,
            center = Offset(cx, cy),
            style = Stroke(width = r * 0.085f)
        )
        // Subtle inner calibration ring
        drawCircle(
            color = accentColor.copy(alpha = 0.72f),
            radius = r * 0.68f,
            center = Offset(cx, cy),
            style = Stroke(width = r * 0.045f)
        )

        // Six optical diaphragm blades (normalized to 108-unit icon coordinates)
        fun pt(ux: Float, uy: Float): Offset = Offset(
            cx + ((ux - 54f) / 31f) * r,
            cy + ((uy - 54f) / 31f) * r
        )

        val bladeStroke = r * 0.075f
        val blades = listOf(
            pt(46f, 35f) to pt(68f, 46f),
            pt(62f, 35f) to pt(73f, 58f),
            pt(73f, 49f) to pt(62f, 73f),
            pt(62f, 73f) to pt(40f, 62f),
            pt(46f, 73f) to pt(35f, 50f),
            pt(35f, 59f) to pt(46f, 35f)
        )
        for ((start, end) in blades) {
            drawLine(
                color = ringColor,
                start = start,
                end = end,
                strokeWidth = bladeStroke,
                cap = StrokeCap.Round
            )
        }

        // Focal core
        drawCircle(color = accentColor, radius = r * 0.18f, center = Offset(cx, cy))
        drawCircle(color = coreColor, radius = r * 0.09f, center = Offset(cx, cy))
    }
}

@Composable
fun SilvergrainBrandHeader(
    subtitle: String? = null,
    modifier: Modifier = Modifier
) {
    Row(
        modifier = modifier,
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        SilvergrainLogoMark(size = 34.dp)
        Column(verticalArrangement = Arrangement.spacedBy(1.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(7.dp)
            ) {
                Text(
                    text = "SILVERGRAIN",
                    color = Color(0xFFF1F0E8),
                    fontSize = 15.sp,
                    fontWeight = FontWeight.SemiBold,
                    letterSpacing = 2.6.sp
                )
                Text(
                    text = "STUDIO",
                    color = Color(0xFF8CA591),
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Medium,
                    letterSpacing = 2.0.sp
                )
            }
            if (!subtitle.isNullOrBlank()) {
                Text(
                    text = subtitle,
                    color = Color(0xFF98A39A),
                    fontSize = 12.sp
                )
            }
        }
    }
}
