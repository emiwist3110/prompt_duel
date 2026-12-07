Add-Type -AssemblyName System.Drawing

$outDir = Join-Path $PSScriptRoot "..\public\icons"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

function Draw-PromptDuelIcon {
  param([int]$Size, [string]$Path)

  $bitmap = New-Object System.Drawing.Bitmap($Size, $Size)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $graphics.Clear([System.Drawing.Color]::FromArgb(255, 10, 10, 11))

  $rect = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)
  $background = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $rect,
    [System.Drawing.Color]::FromArgb(255, 20, 20, 30),
    [System.Drawing.Color]::FromArgb(255, 5, 5, 8),
    45
  )
  $graphics.FillRectangle($background, $rect)

  $yellow = [System.Drawing.Color]::FromArgb(255, 255, 214, 10)
  $blue = [System.Drawing.Color]::FromArgb(255, 59, 130, 246)
  $white = [System.Drawing.Color]::FromArgb(235, 255, 255, 255)

  $borderInset = [int]($Size * 0.035)
  $borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(46, 255, 255, 255), [float]($Size * 0.004))
  $rounded = New-Object System.Drawing.Drawing2D.GraphicsPath
  $diameter = [float]($Size * 0.24)
  $rounded.AddArc($borderInset, $borderInset, $diameter, $diameter, 180, 90)
  $rounded.AddArc($Size - $borderInset - $diameter, $borderInset, $diameter, $diameter, 270, 90)
  $rounded.AddArc($Size - $borderInset - $diameter, $Size - $borderInset - $diameter, $diameter, $diameter, 0, 90)
  $rounded.AddArc($borderInset, $Size - $borderInset - $diameter, $diameter, $diameter, 90, 90)
  $rounded.CloseFigure()
  $graphics.DrawPath($borderPen, $rounded)

  $center = $Size / 2.0

  $glowBlue = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(26, 59, 130, 246))
  $graphics.FillEllipse($glowBlue, $center - $Size * 0.31, $center - $Size * 0.31, $Size * 0.62, $Size * 0.62)

  function Draw-Blade {
    param(
      [System.Drawing.PointF]$Start,
      [System.Drawing.PointF]$End,
      [System.Drawing.Color]$Color
    )

    $glowWidths = @(
      @{ W = 0.14; A = 22 },
      @{ W = 0.09; A = 40 },
      @{ W = 0.05; A = 90 }
    )
    foreach ($glow in $glowWidths) {
      $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb($glow.A, $Color.R, $Color.G, $Color.B), [float]($Size * $glow.W))
      $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
      $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
      $graphics.DrawLine($pen, $Start, $End)
      $pen.Dispose()
    }

    $blade = New-Object System.Drawing.Pen($Color, [float]($Size * 0.030))
    $blade.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $blade.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $graphics.DrawLine($blade, $Start, $End)
    $blade.Dispose()

    $core = New-Object System.Drawing.Pen($white, [float]($Size * 0.008))
    $core.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $core.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $graphics.DrawLine($core, $Start, $End)
    $core.Dispose()
  }

  $yellowStart = New-Object System.Drawing.PointF([float]($Size * 0.22), [float]($Size * 0.79))
  $yellowEnd = New-Object System.Drawing.PointF([float]($Size * 0.79), [float]($Size * 0.22))
  $blueStart = New-Object System.Drawing.PointF([float]($Size * 0.79), [float]($Size * 0.79))
  $blueEnd = New-Object System.Drawing.PointF([float]($Size * 0.22), [float]($Size * 0.22))

  Draw-Blade -Start $blueStart -End $blueEnd -Color $blue
  Draw-Blade -Start $yellowStart -End $yellowEnd -Color $yellow

  $guardBrushYellow = New-Object System.Drawing.SolidBrush($yellow)
  $guardBrushBlue = New-Object System.Drawing.SolidBrush($blue)
  $guardWidth = [float]($Size * 0.035)
  $guardLength = [float]($Size * 0.12)

  $graphics.TranslateTransform([float]($Size * 0.255), [float]($Size * 0.755))
  $graphics.RotateTransform(-45)
  $graphics.FillRectangle($guardBrushYellow, -$guardLength / 2, -$guardWidth / 2, $guardLength, $guardWidth)
  $graphics.ResetTransform()

  $graphics.TranslateTransform([float]($Size * 0.745), [float]($Size * 0.755))
  $graphics.RotateTransform(45)
  $graphics.FillRectangle($guardBrushBlue, -$guardLength / 2, -$guardWidth / 2, $guardLength, $guardWidth)
  $graphics.ResetTransform()

  $sparkSize = [float]($Size * 0.055)
  $sparkGlow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(70, 255, 255, 255))
  $graphics.FillEllipse($sparkGlow, $center - $sparkSize * 1.7, $center - $sparkSize * 1.7, $sparkSize * 3.4, $sparkSize * 3.4)
  $sparkPoints = [System.Drawing.PointF[]]@(
    [System.Drawing.PointF]::new([single]$center, [single]($center - $sparkSize)),
    [System.Drawing.PointF]::new([single]($center + $sparkSize), [single]$center),
    [System.Drawing.PointF]::new([single]$center, [single]($center + $sparkSize)),
    [System.Drawing.PointF]::new([single]($center - $sparkSize), [single]$center)
  )
  $graphics.FillPolygon((New-Object System.Drawing.SolidBrush($white)), $sparkPoints)

  $graphics.Dispose()
  $bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bitmap.Dispose()
}

foreach ($size in @(192, 512, 180, 32)) {
  Draw-PromptDuelIcon -Size $size -Path (Join-Path $outDir "icon-$size.png")
}

Draw-PromptDuelIcon -Size 512 -Path (Join-Path $outDir "icon-maskable-512.png")
Write-Output "Generated PWA icons in $outDir"
