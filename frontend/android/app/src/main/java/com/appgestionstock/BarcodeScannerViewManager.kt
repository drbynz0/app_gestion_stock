package com.appgestionstock

import android.annotation.SuppressLint
import android.util.Log
import android.view.View
import android.widget.FrameLayout
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleOwner
import com.facebook.react.bridge.Arguments
import com.facebook.react.common.MapBuilder
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

/** Caméra native Android : l'analyse reste entièrement sur l'appareil. */
class BarcodeScannerViewManager : SimpleViewManager<BarcodeScannerView>() {
  override fun getName() = "BarcodeScannerView"

  override fun createViewInstance(context: ThemedReactContext) = BarcodeScannerView(context)

  @ReactProp(name = "enabled", defaultBoolean = true)
  fun setEnabled(view: BarcodeScannerView, enabled: Boolean) = view.setScanningEnabled(enabled)

  override fun getExportedCustomDirectEventTypeConstants() =
    MapBuilder.of("topBarcodeRead", MapBuilder.of("registrationName", "onBarcodeRead"))
}

class BarcodeScannerView(private val reactContext: ThemedReactContext) : FrameLayout(reactContext) {
  private val previewView = PreviewView(context)
  private val analysisExecutor: ExecutorService = Executors.newSingleThreadExecutor()
  private var cameraProvider: ProcessCameraProvider? = null
  private var isEnabled = true
  private var lastValue: String? = null
  private var lastReadAt = 0L

  init {
    addView(previewView, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    bindCamera()
  }

  override fun onDetachedFromWindow() {
    cameraProvider?.unbindAll()
    analysisExecutor.shutdown()
    super.onDetachedFromWindow()
  }

  fun setScanningEnabled(enabled: Boolean) {
    isEnabled = enabled
    if (enabled) bindCamera() else cameraProvider?.unbindAll()
  }

  @SuppressLint("UnsafeOptInUsageError")
  private fun bindCamera() {
    if (!isEnabled) return
    val activity = reactContext.currentActivity as? LifecycleOwner ?: return
    val providerFuture = ProcessCameraProvider.getInstance(context)
    providerFuture.addListener({
      try {
        val provider = providerFuture.get()
        cameraProvider = provider
        val preview = Preview.Builder().build().also { it.surfaceProvider = previewView.surfaceProvider }
        val scanner = BarcodeScanning.getClient()
        val analysis = ImageAnalysis.Builder()
          .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
          .build()
        analysis.setAnalyzer(analysisExecutor) { imageProxy ->
          val mediaImage = imageProxy.image
          if (mediaImage == null || !isEnabled) {
            imageProxy.close()
            return@setAnalyzer
          }
          val image = InputImage.fromMediaImage(mediaImage, imageProxy.imageInfo.rotationDegrees)
          scanner.process(image)
            .addOnSuccessListener { values -> values.firstOrNull()?.rawValue?.let(::emitIfNew) }
            .addOnCompleteListener { imageProxy.close() }
        }
        provider.unbindAll()
        provider.bindToLifecycle(activity, CameraSelector.DEFAULT_BACK_CAMERA, preview, analysis)
      } catch (error: Exception) {
        Log.e("BarcodeScanner", "Unable to start the camera", error)
      }
    }, ContextCompat.getMainExecutor(context))
  }

  private fun emitIfNew(value: String) {
    val now = System.currentTimeMillis()
    if (value == lastValue && now - lastReadAt < 1200) return
    lastValue = value
    lastReadAt = now
    val event = Arguments.createMap().apply { putString("value", value) }
    reactContext.getJSModule(com.facebook.react.uimanager.events.RCTEventEmitter::class.java)
      .receiveEvent(id, "topBarcodeRead", event)
  }
}
