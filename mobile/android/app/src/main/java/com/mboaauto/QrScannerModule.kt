package com.mboaauto

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning

class QrScannerModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "QrScanner"

    @ReactMethod
    fun scanQrCode(promise: Promise) {
        val activity = reactContext.currentActivity
        if (activity == null) {
            promise.reject("QR_NO_ACTIVITY", "Activité Android indisponible.")
            return
        }

        val options = GmsBarcodeScannerOptions.Builder()
            .setBarcodeFormats(Barcode.FORMAT_QR_CODE)
            .enableAutoZoom()
            .build()

        val scanner = GmsBarcodeScanning.getClient(activity, options)
        scanner.startScan()
            .addOnSuccessListener { barcode ->
                val raw = barcode.rawValue ?: ""
                if (raw.isNotBlank()) {
                    promise.resolve(raw)
                } else {
                    promise.reject("QR_EMPTY", "QR Code vide.")
                }
            }
            .addOnCanceledListener {
                promise.reject("QR_CANCELLED", "Scan annulé.")
            }
            .addOnFailureListener { e ->
                promise.reject("QR_SCAN_ERR", e.message ?: "Impossible de scanner le QR Code.", e)
            }
    }
}
