package com.nayak.pdfbondhu

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.ActivityManager
import android.app.DownloadManager
import android.content.ClipData
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.media.ExifInterface
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Looper
import android.os.PowerManager
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.AlarmClock
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.provider.Settings
import android.util.Base64
import android.view.HapticFeedbackConstants
import android.view.View
import android.view.ViewGroup
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import com.google.android.play.core.review.ReviewManagerFactory
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var adBannerContainer: FrameLayout
    private lateinit var splashOverlay: LinearLayout
    private lateinit var offlineOverlay: LinearLayout
    private lateinit var retryButton: Button
    private lateinit var assetLoader: WebViewAssetLoader

    private val ioExecutor = Executors.newSingleThreadExecutor()
    private val otaDir: File by lazy { File(filesDir, "ota_www").apply { mkdirs() } }
    private val externalDocDir: File by lazy { File(cacheDir, "external_doc").apply { mkdirs() } }
    private val scanReadyDir: File by lazy { File(filesDir, "scan_ready").apply { mkdirs() } }
    private val adManager: OneoraAdManager by lazy { OneoraAdManager(this) }
    private val billingManager: OneoraBillingManager by lazy { OneoraBillingManager(this) }

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingChooserParams: WebChromeClient.FileChooserParams? = null
    private var cameraPhotoUri: Uri? = null
    private var cameraPhotoFilePath: String? = null
    private var cameraPhotoIsMediaStore: Boolean = false
    private var pendingWebPermissionRequest: PermissionRequest? = null
    private var pendingGeolocationOrigin: String? = null
    private var pendingGeolocationCallback: GeolocationPermissions.Callback? = null
    private var hasLoadedOnce = false
    private var isFileChooserActive = false
    @Volatile private var rendererRecreatedDuringCapture = false
    private val appLaunchMs = System.currentTimeMillis()
    private var lastBackPressedMs = 0L
    private var lastOtaCheckMs = 0L
    private var lastNotifPromptMs = 0L
    private var otaUpdatePendingApply = false
    @Volatile private var pendingExternalDocUrl: String? = null
    @Volatile private var pendingExternalDocName: String? = null
    @Volatile private var pendingExternalDocMime: String? = null
    @Volatile private var pendingExternalMultiDocsJson: String? = null
    @Volatile private var pendingShortcutTool: String? = null
    @Volatile private var pendingShortcutNoteId: String? = null
    @Volatile private var pendingRecoveredScanUrl: String? = null
    private var isFlashlightOn = false
    private var nativeLocationListener: LocationListener? = null
    private val nativeLocationCancelSignals = mutableListOf<android.os.CancellationSignal>()
    private val chunkedSaveFiles = java.util.concurrent.ConcurrentHashMap<String, File>()

    private val notificationPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            runCatching {
                getSharedPreferences("oneora_notif_prefs", Context.MODE_PRIVATE)
                    .edit()
                    .putBoolean("asked_once", true)
                    .apply()
            }
            if (::webView.isInitialized && hasLoadedOnce) {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('oneora:notifperm', { detail: { granted: ${granted} } }));",
                    null
                )
            }
        }

    private val fileChooserLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            isFileChooserActive = false
            val wasRendererKilled = rendererRecreatedDuringCapture
            rendererRecreatedDuringCapture = false
            val callback = if (wasRendererKilled) null else filePathCallback
            filePathCallback = null

            val camPrefs = getSharedPreferences("oneora_cam_state", Context.MODE_PRIVATE)
            if (cameraPhotoUri == null) {
                camPrefs.getString("pending_uri", null)?.let { saved ->
                    cameraPhotoUri = runCatching { Uri.parse(saved) }.getOrNull()
                }
            }
            if (cameraPhotoFilePath == null) {
                cameraPhotoFilePath = camPrefs.getString("pending_path", null)
            }
            if (!cameraPhotoIsMediaStore) {
                cameraPhotoIsMediaStore = camPrefs.getBoolean("pending_is_mediastore", false)
            }

            val pendingUri = cameraPhotoUri
            val pendingPath = cameraPhotoFilePath
            val pendingIsMediaStore = cameraPhotoIsMediaStore

            if (result.resultCode != Activity.RESULT_OK) {
                // Remove empty MediaStore placeholder row if user cancelled the camera
                if (pendingIsMediaStore && pendingUri != null) {
                    runCatching { contentResolver.delete(pendingUri, null, null) }
                }
                clearPendingCameraState()
                callback?.onReceiveValue(null)
                return@registerForActivityResult
            }

            val data = result.data
            val uris = mutableListOf<Uri>()

            val clipData = data?.clipData
            if (clipData != null && clipData.itemCount > 0) {
                for (i in 0 until clipData.itemCount) {
                    clipData.getItemAt(i)?.uri?.let { uris.add(it) }
                }
            } else if (data?.data != null) {
                uris.add(data.data!!)
            }

            if (uris.isEmpty()) {
                val photoFile = pendingPath?.let { File(it) }
                val hasFileBytes = photoFile != null && photoFile.exists() && photoFile.length() > 0L
                val hasStreamBytes = if (!hasFileBytes && pendingUri != null) {
                    runCatching {
                        contentResolver.openInputStream(pendingUri)?.use { it.read() != -1 } ?: false
                    }.getOrDefault(false)
                } else {
                    false
                }

                if (pendingUri != null && (hasFileBytes || hasStreamBytes)) {
                    uris.add(pendingUri)
                } else {
                    // Fallback for OEM cameras that ignore EXTRA_OUTPUT and return a Bitmap in extras["data"]
                    val thumbBitmap: Bitmap? = runCatching {
                        @Suppress("DEPRECATION")
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                            data?.extras?.getParcelable("data", Bitmap::class.java)
                        } else {
                            data?.extras?.get("data") as? Bitmap
                        }
                    }.getOrNull()

                    if (thumbBitmap != null) {
                        runCatching {
                            scanReadyDir.mkdirs()
                            val outFile = File(scanReadyDir, "scan_thumb_${System.currentTimeMillis()}.jpg")
                            FileOutputStream(outFile).use { fos ->
                                thumbBitmap.compress(Bitmap.CompressFormat.JPEG, 92, fos)
                                fos.flush()
                            }
                            if (outFile.exists() && outFile.length() > 0L) {
                                val outUri = FileProvider.getUriForFile(this, "${packageName}.fileprovider", outFile)
                                uris.add(outUri)
                            }
                        }
                    }
                }
            }

            // If user picked from Gallery in chooser instead of Camera, remove unused empty MediaStore row
            val usedPendingCameraUri = pendingUri != null && uris.contains(pendingUri)
            if (pendingIsMediaStore && pendingUri != null && !usedPendingCameraUri) {
                runCatching { contentResolver.delete(pendingUri, null, null) }
            }

            clearPendingCameraState()

            if (uris.isEmpty()) {
                Toast.makeText(this, "Could not read camera photo. Try Import Photos.", Toast.LENGTH_SHORT).show()
                callback?.onReceiveValue(null)
                return@registerForActivityResult
            }

            if (callback == null) {
                // Activity was recreated by Android's Low Memory Killer while the Camera app was open!
                recoverCapturedPhotoIntoScanner(uris.first(), deleteSourceMediaStore = pendingIsMediaStore && usedPendingCameraUri)
                return@registerForActivityResult
            }

            if (usedPendingCameraUri) {
                // Downscale huge 48MP-108MP camera captures natively (<= 2200px, upright EXIF) on background thread
                // so WebView never runs out of memory on 3GB-4GB RAM phones, and clean temp MediaStore entry.
                val rawList = uris.toList()
                ioExecutor.execute {
                    val processed = rawList.map { rawUri ->
                        val isTempMedia = pendingIsMediaStore && rawUri == pendingUri
                        prepareWebSafeImageUri(rawUri, deleteSourceMediaStore = isTempMedia)
                    }
                    runOnUiThread {
                        runCatching { callback.onReceiveValue(processed.toTypedArray()) }
                    }
                }
            } else {
                callback.onReceiveValue(uris.toTypedArray())
            }
        }

    private val cameraPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            val webReq = pendingWebPermissionRequest
            if (webReq != null) {
                pendingWebPermissionRequest = null
                if (granted) {
                    webReq.grant(webReq.resources)
                } else {
                    webReq.deny()
                }
                return@registerForActivityResult
            }

            val params = pendingChooserParams
            if (params != null && filePathCallback != null) {
                pendingChooserParams = null
                if (!granted && params.isCaptureEnabled) {
                    Toast.makeText(
                        this,
                        "Camera permission denied. Opening gallery picker instead.",
                        Toast.LENGTH_SHORT
                    ).show()
                }
                launchFileAndCameraChooser(params, allowCamera = granted)
            }
        }

    private val webMediaPermissionsLauncher =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { results ->
            val webReq = pendingWebPermissionRequest ?: return@registerForActivityResult
            pendingWebPermissionRequest = null
            val grantedResources = mutableListOf<String>()
            for (res in webReq.resources) {
                when (res) {
                    PermissionRequest.RESOURCE_VIDEO_CAPTURE -> {
                        if (results[Manifest.permission.CAMERA] == true || hasCameraPermission()) {
                            grantedResources.add(res)
                        }
                    }
                    PermissionRequest.RESOURCE_AUDIO_CAPTURE -> {
                        if (results[Manifest.permission.RECORD_AUDIO] == true || hasAudioPermission()) {
                            grantedResources.add(res)
                        }
                    }
                    else -> grantedResources.add(res)
                }
            }
            if (grantedResources.isNotEmpty()) {
                webReq.grant(grantedResources.toTypedArray())
            } else {
                webReq.deny()
            }
        }

    private val locationPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { results ->
            val origin = pendingGeolocationOrigin
            val callback = pendingGeolocationCallback
            pendingGeolocationOrigin = null
            pendingGeolocationCallback = null
            val anyGranted =
                results[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
                results[Manifest.permission.ACCESS_COARSE_LOCATION] == true ||
                hasFineLocationPermission() ||
                hasCoarseLocationPermission()
            runCatching {
                callback?.invoke(origin, anyGranted, false)
            }
            runOnUiThread {
                if (anyGranted) {
                    startNativeLocationUpdatesInternal()
                }
                if (::webView.isInitialized) {
                    webView.evaluateJavascript(
                        "window.onOneoraNativeLocationResult && window.onOneoraNativeLocationResult($anyGranted);",
                        null
                    )
                }
            }
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        val rootContainer = findViewById<View>(R.id.rootContainer)
        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, windowInsets ->
            val insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or
                    WindowInsetsCompat.Type.displayCutout() or
                    WindowInsetsCompat.Type.ime()
            )
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom)
            WindowInsetsCompat.CONSUMED
        }

        webView = findViewById(R.id.webView)
        webView.setBackgroundColor(ContextCompat.getColor(this, R.color.oneora_splash_bg))
        adBannerContainer = findViewById(R.id.adBannerContainer)
        splashOverlay = findViewById(R.id.splashOverlay)
        offlineOverlay = findViewById(R.id.offlineOverlay)
        retryButton = findViewById(R.id.retryButton)

        adManager.attachBannerContainer(this, adBannerContainer)
        adManager.initializeConsentAndAds(this)

        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/", LocalAndOtaPathHandler())
            .build()

        retryButton.setOnClickListener {
            offlineOverlay.visibility = View.GONE
            splashOverlay.visibility = View.VISIBLE
            loadAppUrl()
        }

        // If user installed a newer APK build, clear any stale OTA cache so new bundled assets load immediately
        val otaPrefs = getSharedPreferences("oneora_ota", Context.MODE_PRIVATE)
        if (otaPrefs.getInt("bundled_version_code", -1) != BuildConfig.VERSION_CODE) {
            runCatching {
                otaDir.deleteRecursively()
                otaDir.mkdirs()
            }
            otaPrefs.edit()
                .remove("ota_hash")
                .remove("ota_build_hash")
                .remove("ota_version")
                .putInt("bundled_version_code", BuildConfig.VERSION_CODE)
                .apply()
        }

        // Clean stale temporary camera captures older than 2 hours (never wipe fresh active captures)
        runCatching {
            val cutoff = System.currentTimeMillis() - 2 * 60 * 60 * 1000L
            listOfNotNull(
                File(cacheDir, "captures"),
                externalCacheDir?.let { File(it, "captures") },
                File(filesDir, "captures"),
                scanReadyDir,
                getExternalFilesDir(Environment.DIRECTORY_PICTURES)
            ).forEach { dir ->
                dir.listFiles()?.forEach { f ->
                    if (f.isFile && f.name.startsWith("scan_") && f.lastModified() < cutoff) {
                        f.delete()
                    }
                }
            }
        }

        savedInstanceState?.let { st ->
            st.getString("cameraPhotoUri")?.let { s ->
                cameraPhotoUri = runCatching { Uri.parse(s) }.getOrNull()
            }
            cameraPhotoFilePath = st.getString("cameraPhotoFilePath")
            cameraPhotoIsMediaStore = st.getBoolean("cameraPhotoIsMediaStore", false)
            pendingExternalDocUrl = st.getString("pendingExternalDocUrl")
            pendingExternalDocName = st.getString("pendingExternalDocName")
            pendingExternalDocMime = st.getString("pendingExternalDocMime")
            pendingExternalMultiDocsJson = st.getString("pendingExternalMultiDocsJson")
            pendingShortcutTool = st.getString("pendingShortcutTool")
            pendingShortcutNoteId = st.getString("pendingShortcutNoteId")
            pendingRecoveredScanUrl = st.getString("pendingRecoveredScanUrl")
        }

        runCatching { configureWebView() }.onFailure {
            Toast.makeText(this, "Updating Android System WebView may be required.", Toast.LENGTH_LONG).show()
        }
        setupBackNavigation()
        runCatching { handleIncomingDocumentIntent(intent) }
        runCatching { loadAppUrl() }
        // Ensure high-priority reminder channel exists early (permission prompt is deferred until first reminder)
        runCatching { ReminderReceiver.ensureNotificationChannel(this) }
        checkForOtaUpdateAsync(manualTrigger = false)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        cameraPhotoUri?.let { outState.putString("cameraPhotoUri", it.toString()) }
        cameraPhotoFilePath?.let { outState.putString("cameraPhotoFilePath", it) }
        outState.putBoolean("cameraPhotoIsMediaStore", cameraPhotoIsMediaStore)
        pendingExternalDocUrl?.let { outState.putString("pendingExternalDocUrl", it) }
        pendingExternalDocName?.let { outState.putString("pendingExternalDocName", it) }
        pendingExternalDocMime?.let { outState.putString("pendingExternalDocMime", it) }
        pendingExternalMultiDocsJson?.let { outState.putString("pendingExternalMultiDocsJson", it) }
        pendingShortcutTool?.let { outState.putString("pendingShortcutTool", it) }
        pendingShortcutNoteId?.let { outState.putString("pendingShortcutNoteId", it) }
        pendingRecoveredScanUrl?.let { outState.putString("pendingRecoveredScanUrl", it) }
    }

    private fun recoverCapturedPhotoIntoScanner(uri: Uri, deleteSourceMediaStore: Boolean = false) {
        ioExecutor.execute {
            runCatching {
                val safeUri = prepareWebSafeImageUri(uri, deleteSourceMediaStore)
                externalDocDir.mkdirs()
                val token = "recovered_scan_${System.currentTimeMillis()}.jpg"
                val destFile = File(externalDocDir, token)
                contentResolver.openInputStream(safeUri)?.use { input ->
                    FileOutputStream(destFile).use { output ->
                        input.copyTo(output)
                        output.flush()
                    }
                } ?: return@runCatching
                if (destFile.exists() && destFile.length() > 0L) {
                    val localUrl = "./__external_doc__/$token"
                    pendingRecoveredScanUrl = localUrl
                    getSharedPreferences("oneora_cam_state", Context.MODE_PRIVATE)
                        .edit()
                        .putString("pending_recovered_scan_url", localUrl)
                        .apply()
                    runOnUiThread {
                        if (hasLoadedOnce) dispatchPendingRecoveredScanToWeb()
                    }
                }
            }
        }
    }

    private fun dispatchPendingRecoveredScanToWeb() {
        val camPrefs = getSharedPreferences("oneora_cam_state", Context.MODE_PRIVATE)
        val url = pendingRecoveredScanUrl ?: camPrefs.getString("pending_recovered_scan_url", null) ?: return
        val qUrl = JSONObject.quote(url)
        if (::webView.isInitialized) {
            webView.evaluateJavascript(
                "(function(){ if (typeof window.openScannedPhotoFromAndroid === 'function') { window.openScannedPhotoFromAndroid($qUrl); return 'ok'; } return 'wait'; })();"
            ) { res ->
                if (res == "\"ok\"") {
                    pendingRecoveredScanUrl = null
                    camPrefs.edit().remove("pending_recovered_scan_url").apply()
                } else {
                    webView.postDelayed({ dispatchPendingRecoveredScanToWeb() }, 450L)
                }
            }
        }
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(
                    this,
                    Manifest.permission.POST_NOTIFICATIONS
                ) != PackageManager.PERMISSION_GRANTED
            ) {
                runCatching {
                    getSharedPreferences("oneora_notif_prefs", Context.MODE_PRIVATE)
                        .edit()
                        .putBoolean("asked_once", true)
                        .apply()
                    notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingDocumentIntent(intent)
    }

    private fun inferMimeFromExtension(name: String): String {
        val lower = name.lowercase()
        return when {
            lower.endsWith(".pdf") -> "application/pdf"
            lower.endsWith(".docx") -> "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            lower.endsWith(".doc") -> "application/msword"
            lower.endsWith(".rtf") -> "application/rtf"
            lower.endsWith(".xlsx") -> "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            lower.endsWith(".xls") -> "application/vnd.ms-excel"
            lower.endsWith(".csv") -> "text/csv"
            lower.endsWith(".ods") -> "application/vnd.oasis.opendocument.spreadsheet"
            lower.endsWith(".pptx") -> "application/vnd.openxmlformats-officedocument.presentationml.presentation"
            lower.endsWith(".ppt") -> "application/vnd.ms-powerpoint"
            lower.endsWith(".txt") -> "text/plain"
            lower.endsWith(".zip") -> "application/zip"
            lower.endsWith(".jpg") || lower.endsWith(".jpeg") -> "image/jpeg"
            lower.endsWith(".png") -> "image/png"
            lower.endsWith(".webp") -> "image/webp"
            lower.endsWith(".gif") -> "image/gif"
            lower.endsWith(".bmp") -> "image/bmp"
            else -> "application/octet-stream"
        }
    }

    private fun inferExtensionFromMime(mime: String?): String {
        return when (mime?.lowercase()?.substringBefore(';')?.trim()) {
            "application/pdf" -> "pdf"
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document" -> "docx"
            "application/msword" -> "doc"
            "application/rtf", "text/rtf" -> "rtf"
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" -> "xlsx"
            "application/vnd.ms-excel" -> "xls"
            "text/csv", "text/comma-separated-values" -> "csv"
            "application/vnd.oasis.opendocument.spreadsheet" -> "ods"
            "application/vnd.openxmlformats-officedocument.presentationml.presentation" -> "pptx"
            "application/vnd.ms-powerpoint" -> "ppt"
            "text/plain" -> "txt"
            "application/zip", "application/x-zip-compressed" -> "zip"
            "image/jpeg", "image/jpg" -> "jpg"
            "image/png" -> "png"
            "image/webp" -> "webp"
            "image/gif" -> "gif"
            "image/bmp" -> "bmp"
            else -> "bin"
        }
    }

    private fun handleIncomingDocumentIntent(incoming: Intent?) {
        if (incoming == null) return
        val action = incoming.action ?: return

        // Handle native Home Screen App Shortcut or Notification Tap
        val shortcutTool = incoming.getStringExtra("shortcut_tool")
        val shortcutNoteId = incoming.getStringExtra("shortcut_note_id")
        if (!shortcutTool.isNullOrBlank()) {
            pendingShortcutTool = shortcutTool
            pendingShortcutNoteId = shortcutNoteId?.takeIf { it.isNotBlank() }
            if (hasLoadedOnce) {
                dispatchPendingShortcutToWeb()
            }
            return
        }

        // Handle Multi-File Share (e.g. multiple photos from Gallery / WhatsApp -> Instant PDF)
        if (action == Intent.ACTION_SEND_MULTIPLE) {
            val uris = mutableListOf<Uri>()
            @Suppress("DEPRECATION")
            val listExtra = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                incoming.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri::class.java)
            } else {
                incoming.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM)
            }
            if (listExtra != null) uris.addAll(listExtra)
            if (uris.isEmpty()) {
                val clip = incoming.clipData
                if (clip != null) {
                    for (i in 0 until clip.itemCount) {
                        clip.getItemAt(i)?.uri?.let { uris.add(it) }
                    }
                }
            }
            if (uris.isEmpty()) return

            ioExecutor.execute {
                runCatching {
                    externalDocDir.mkdirs()
                    val docCutoff = System.currentTimeMillis() - 60_000L
                    externalDocDir.listFiles()?.forEach { f ->
                        if (f.isFile && !f.name.startsWith("recovered_scan_") && f.lastModified() < docCutoff) {
                            f.delete()
                        }
                    }
                    val arr = JSONArray()
                    val stamp = System.currentTimeMillis()
                    uris.take(40).forEachIndexed { idx, uri ->
                        val resolvedMime = runCatching { contentResolver.getType(uri) }.getOrNull()
                            ?.takeIf { it.isNotBlank() && it != "*/*" && it != "application/octet-stream" }
                        val fallbackExt = inferExtensionFromMime(resolvedMime)
                        val displayName = queryDisplayName(uri) ?: "File_${idx + 1}.$fallbackExt"
                        val finalMime = resolvedMime ?: inferMimeFromExtension(displayName)
                        val safeExt = displayName.substringAfterLast('.', fallbackExt)
                            .lowercase()
                            .replace(Regex("[^a-z0-9]"), "")
                            .take(8)
                            .ifBlank { fallbackExt }
                        val token = "multi_${stamp}_${idx}.$safeExt"
                        val destFile = File(externalDocDir, token)
                        contentResolver.openInputStream(uri)?.use { input ->
                            FileOutputStream(destFile).use { output ->
                                input.copyTo(output)
                                output.flush()
                            }
                        }
                        if (destFile.exists() && destFile.length() > 0L) {
                            arr.put(
                                JSONObject()
                                    .put("url", "./__external_doc__/$token")
                                    .put("name", displayName)
                                    .put("mime", finalMime)
                            )
                        }
                    }
                    if (arr.length() == 0) return@runCatching
                    if (arr.length() == 1) {
                        val single = arr.getJSONObject(0)
                        pendingExternalDocUrl = single.getString("url")
                        pendingExternalDocName = single.getString("name")
                        pendingExternalDocMime = single.getString("mime")
                        runOnUiThread { if (hasLoadedOnce) dispatchPendingExternalDocToWeb() }
                    } else {
                        pendingExternalMultiDocsJson = arr.toString()
                        runOnUiThread { if (hasLoadedOnce) dispatchPendingExternalMultiDocsToWeb() }
                    }
                }.onFailure {
                    runOnUiThread {
                        Toast.makeText(this@MainActivity, "Could not read shared files.", Toast.LENGTH_SHORT).show()
                    }
                }
            }
            return
        }

        val uri: Uri? = when (action) {
            Intent.ACTION_VIEW -> incoming.data
            Intent.ACTION_SEND -> {
                @Suppress("DEPRECATION")
                val streamUri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    incoming.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
                } else {
                    incoming.getParcelableExtra(Intent.EXTRA_STREAM)
                }
                streamUri ?: incoming.clipData?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.uri
            }
            else -> null
        }
        if (uri == null) return

        val resolvedMime = runCatching { contentResolver.getType(uri) }.getOrNull()
            ?.takeIf { it.isNotBlank() && it != "*/*" && it != "application/octet-stream" }
            ?: incoming.type?.takeIf { it.isNotBlank() && it != "*/*" }
        val rawName = queryDisplayName(uri)
        val fallbackExt = inferExtensionFromMime(resolvedMime)
        val displayName = rawName ?: "Document.$fallbackExt"
        val finalMime = resolvedMime ?: inferMimeFromExtension(displayName)
        val safeExt = displayName.substringAfterLast('.', fallbackExt)
            .lowercase()
            .replace(Regex("[^a-z0-9]"), "")
            .take(8)
            .ifBlank { fallbackExt }

        ioExecutor.execute {
            runCatching {
                externalDocDir.mkdirs()
                val docCutoff = System.currentTimeMillis() - 60_000L
                externalDocDir.listFiles()?.forEach { f ->
                    if (f.isFile && !f.name.startsWith("recovered_scan_") && f.lastModified() < docCutoff) {
                        f.delete()
                    }
                }
                val token = "opened_${System.currentTimeMillis()}.$safeExt"
                val destFile = File(externalDocDir, token)
                contentResolver.openInputStream(uri)?.use { input ->
                    FileOutputStream(destFile).use { output ->
                        input.copyTo(output)
                        output.flush()
                    }
                } ?: return@runCatching

                if (!destFile.exists() || destFile.length() <= 0L) return@runCatching

                pendingExternalDocUrl = "./__external_doc__/$token"
                pendingExternalDocName = displayName
                pendingExternalDocMime = finalMime

                runOnUiThread {
                    if (hasLoadedOnce && ::webView.isInitialized) {
                        dispatchPendingExternalDocToWeb()
                    }
                }
            }.onFailure {
                runOnUiThread {
                    Toast.makeText(
                        this@MainActivity,
                        "Could not read selected document file.",
                        Toast.LENGTH_SHORT
                    ).show()
                }
            }
        }
    }

    private fun dispatchPendingExternalDocToWeb() {
        val url = pendingExternalDocUrl ?: return
        val name = pendingExternalDocName ?: "Document"
        val mime = pendingExternalDocMime ?: inferMimeFromExtension(name)
        if (!hasLoadedOnce || !::webView.isInitialized) return
        val qUrl = JSONObject.quote(url)
        val qName = JSONObject.quote(name)
        val qMime = JSONObject.quote(mime)
        webView.evaluateJavascript(
            "(function(){ if (typeof window.openExternalDocFromAndroid === 'function') { window.openExternalDocFromAndroid($qUrl, $qName, $qMime); return 'ok'; } if (typeof window.openExternalPdfFromAndroid === 'function') { window.openExternalPdfFromAndroid($qUrl, $qName); return 'ok'; } return 'wait'; })();"
        ) { res ->
            if (res == "\"ok\"") {
                if (pendingExternalDocUrl == url) {
                    pendingExternalDocUrl = null
                    pendingExternalDocName = null
                    pendingExternalDocMime = null
                }
            } else if (hasLoadedOnce) {
                webView.postDelayed({ dispatchPendingExternalDocToWeb() }, 350L)
            }
        }
    }

    private fun dispatchPendingExternalMultiDocsToWeb() {
        val json = pendingExternalMultiDocsJson ?: return
        if (!hasLoadedOnce || !::webView.isInitialized) return
        val qJson = JSONObject.quote(json)
        webView.evaluateJavascript(
            "(function(){ if (typeof window.openExternalMultiDocsFromAndroid === 'function') { window.openExternalMultiDocsFromAndroid($qJson); return 'ok'; } return 'wait'; })();"
        ) { res ->
            if (res == "\"ok\"") {
                if (pendingExternalMultiDocsJson == json) {
                    pendingExternalMultiDocsJson = null
                }
            } else if (hasLoadedOnce) {
                webView.postDelayed({ dispatchPendingExternalMultiDocsToWeb() }, 350L)
            }
        }
    }

    private fun dispatchPendingShortcutToWeb() {
        val tool = pendingShortcutTool ?: return
        val noteId = pendingShortcutNoteId ?: ""
        pendingShortcutTool = null
        pendingShortcutNoteId = null
        val qTool = JSONObject.quote(tool)
        val qNoteId = JSONObject.quote(noteId)
        webView.evaluateJavascript(
            "(function(){ if (window.openOneoraNotificationTarget && ($qTool === 'oneoraNote' || $qTool === 'oneoraDigest')) { window.openOneoraNotificationTarget($qTool, $qNoteId); } else if (window.openOneoraTool) { window.openOneoraTool($qTool, $qNoteId ? { noteId: $qNoteId } : {}); } })();",
            null
        )
    }

    private fun queryDisplayName(uri: Uri): String? {
        runCatching {
            contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (idx >= 0) {
                        val name = cursor.getString(idx)
                        if (!name.isNullOrBlank()) return name
                    }
                }
            }
        }
        return uri.lastPathSegment?.substringAfterLast('/')?.takeIf { it.isNotBlank() }
    }

    override fun onResume() {
        super.onResume()
        adManager.onResume()
        val now = System.currentTimeMillis()
        if (hasLoadedOnce && now - lastOtaCheckMs > 120_000L) {
            checkForOtaUpdateAsync(manualTrigger = false)
        }
    }

    override fun onPause() {
        adManager.onPause()
        super.onPause()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.setGeolocationEnabled(true)
        settings.allowFileAccess = true
        settings.allowContentAccess = true
        settings.javaScriptCanOpenWindowsAutomatically = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
        settings.userAgentString = "${settings.userAgentString} ONEORAAndroid/${BuildConfig.VERSION_NAME}"

        webView.overScrollMode = View.OVER_SCROLL_NEVER
        webView.addJavascriptInterface(AndroidBridge(), "AndroidBridge")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?
            ): WebResourceResponse? {
                val url = request?.url ?: return null
                return assetLoader.shouldInterceptRequest(url)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                val targetHost = Uri.parse(BuildConfig.APP_URL).host
                val scheme = uri.scheme?.lowercase() ?: ""

                if (scheme == "http" || scheme == "https") {
                    if (uri.host == WebViewAssetLoader.DEFAULT_DOMAIN || uri.host == targetHost) {
                        return false
                    }
                    runCatching { startActivity(Intent(Intent.ACTION_VIEW, uri)) }
                    return true
                }

                if (scheme == "mailto" || scheme == "tel" || scheme == "whatsapp") {
                    runCatching { startActivity(Intent(Intent.ACTION_VIEW, uri)) }
                    return true
                }
                return false
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                hasLoadedOnce = true
                splashOverlay.animate()
                    .alpha(0f)
                    .setDuration(180)
                    .withEndAction {
                        splashOverlay.visibility = View.GONE
                        splashOverlay.alpha = 1f
                    }
                    .start()
                if (otaUpdatePendingApply) {
                    webView.evaluateJavascript(
                        "window.onOneoraUpdateReady && window.onOneoraUpdateReady();",
                        null
                    )
                }
                dispatchPendingExternalDocToWeb()
                dispatchPendingExternalMultiDocsToWeb()
                dispatchPendingShortcutToWeb()
                dispatchPendingRecoveredScanToWeb()
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true && !hasLoadedOnce) {
                    splashOverlay.visibility = View.GONE
                    offlineOverlay.visibility = View.VISIBLE
                }
            }

            override fun onRenderProcessGone(
                view: WebView?,
                detail: RenderProcessGoneDetail?
            ): Boolean {
                // Recover gracefully instead of letting Android hard-crash the entire app on low-RAM / GPU resets.
                // If camera capture is in progress, mark it so the returning photo auto-loads into the scanner!
                if (isFileChooserActive || filePathCallback != null) {
                    rendererRecreatedDuringCapture = true
                    filePathCallback = null
                }
                hasLoadedOnce = false
                runOnUiThread {
                    runCatching {
                        val parent = webView.parent as? ViewGroup
                        val idx = parent?.indexOfChild(webView) ?: 0
                        val lp = webView.layoutParams
                        parent?.removeView(webView)
                        webView.destroy()
                        val fresh = WebView(this@MainActivity)
                        fresh.id = R.id.webView
                        fresh.layoutParams = lp
                        parent?.addView(fresh, idx)
                        webView = fresh
                        configureWebView()
                        loadAppUrl()
                        if (!rendererRecreatedDuringCapture) {
                            Toast.makeText(
                                this@MainActivity,
                                "ONEORA recovered from low memory.",
                                Toast.LENGTH_SHORT
                            ).show()
                        }
                    }
                }
                return true
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback

                if (fileChooserParams == null) {
                    this@MainActivity.filePathCallback?.onReceiveValue(null)
                    this@MainActivity.filePathCallback = null
                    return false
                }

                val acceptsImages = fileChooserParams.acceptTypes.any {
                    it.contains("image", ignoreCase = true) || it == "*/*" || it.isBlank()
                }
                val isDirectCamera = fileChooserParams.isCaptureEnabled

                if (isDirectCamera && !hasCameraPermission()) {
                    pendingChooserParams = fileChooserParams
                    cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
                    return true
                }

                launchFileAndCameraChooser(
                    fileChooserParams,
                    allowCamera = (isDirectCamera || acceptsImages) && hasCameraPermission()
                )
                return true
            }

            override fun onPermissionRequest(request: PermissionRequest?) {
                if (request == null) return
                runOnUiThread {
                    val missing = mutableListOf<String>()
                    if (request.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE) && !hasCameraPermission()) {
                        missing.add(Manifest.permission.CAMERA)
                    }
                    if (request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE) && !hasAudioPermission()) {
                        missing.add(Manifest.permission.RECORD_AUDIO)
                    }
                    if (missing.isNotEmpty()) {
                        pendingWebPermissionRequest = request
                        webMediaPermissionsLauncher.launch(missing.toTypedArray())
                    } else {
                        request.grant(request.resources)
                    }
                }
            }

            override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?
            ) {
                if (callback == null) return
                val safeOrigin = origin ?: ""
                runOnUiThread {
                    if (hasFineLocationPermission() || hasCoarseLocationPermission()) {
                        startNativeLocationUpdatesInternal()
                        callback.invoke(safeOrigin, true, false)
                        return@runOnUiThread
                    }
                    pendingGeolocationCallback?.let { previous ->
                        val previousOrigin = pendingGeolocationOrigin ?: ""
                        runCatching { previous.invoke(previousOrigin, false, false) }
                    }
                    pendingGeolocationOrigin = safeOrigin
                    pendingGeolocationCallback = callback
                    runCatching {
                        locationPermissionLauncher.launch(
                            arrayOf(
                                Manifest.permission.ACCESS_FINE_LOCATION,
                                Manifest.permission.ACCESS_COARSE_LOCATION
                            )
                        )
                    }.onFailure {
                        pendingGeolocationOrigin = null
                        pendingGeolocationCallback = null
                        runCatching { callback.invoke(safeOrigin, false, false) }
                    }
                }
            }
        }

        webView.setDownloadListener { url, userAgent, contentDisposition, mimeType, _ ->
            if (url.startsWith("http://") || url.startsWith("https://")) {
                runCatching {
                    val fileName = URLUtil.guessFileName(url, contentDisposition, mimeType)
                    val request = DownloadManager.Request(Uri.parse(url)).apply {
                        setMimeType(mimeType)
                        addRequestHeader("User-Agent", userAgent)
                        setTitle(fileName)
                        setDescription("Downloading via ONEORA")
                        setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                        setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "ONEORA/$fileName")
                    }
                    val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
                    dm.enqueue(request)
                    Toast.makeText(this, "Downloading $fileName...", Toast.LENGTH_SHORT).show()
                }
            }
        }
    }

    private fun loadAppUrl() {
        webView.settings.cacheMode = if (isNetworkAvailable()) {
            WebSettings.LOAD_DEFAULT
        } else {
            WebSettings.LOAD_CACHE_ELSE_NETWORK
        }
        webView.loadUrl(BuildConfig.APP_URL)
    }

    private fun checkForOtaUpdateAsync(manualTrigger: Boolean = false) {
        if (!isNetworkAvailable()) {
            if (manualTrigger) {
                notifyWebUpdateStatus("offline", "No internet connection. Working offline.")
            }
            return
        }
        lastOtaCheckMs = System.currentTimeMillis()

        ioExecutor.execute {
            runCatching {
                val repo = BuildConfig.GITHUB_REPO.trim()
                val stamp = System.currentTimeMillis()
                val repoParts = repo.split("/")
                val rawGhPagesBase = if (repo.isNotBlank()) "https://raw.githubusercontent.com/$repo/gh-pages" else ""
                val pagesBase = if (repoParts.size == 2 && repoParts[0].isNotBlank() && repoParts[1].isNotBlank()) {
                    "https://${repoParts[0]}.github.io/${repoParts[1]}"
                } else {
                    ""
                }
                val jsDelivrGhPagesBase = if (repo.isNotBlank()) "https://cdn.jsdelivr.net/gh/$repo@gh-pages" else ""
                val rawMainBase = if (repo.isNotBlank()) "https://raw.githubusercontent.com/$repo/main" else ""
                val vercelBase = "https://oneora.app"

                // 1. Primary path: Manifest-driven differential OTA from gh-pages branch (auto-published on EVERY git push!)
                val manifestBases = listOf(rawGhPagesBase, pagesBase, jsDelivrGhPagesBase, vercelBase)
                    .filter { it.isNotBlank() }
                var activeManifestBase = ""
                var manifestText: String? = null
                for (base in manifestBases) {
                    val txt = downloadText("$base/ota-manifest.json?t=$stamp")
                    if (!txt.isNullOrBlank() && txt.contains("\"files\"") && txt.contains("\"buildHash\"")) {
                        manifestText = txt
                        activeManifestBase = base
                        break
                    }
                }

                if (manifestText != null && activeManifestBase.isNotBlank()) {
                    val handled = applyManifestOtaUpdate(manifestText, activeManifestBase, stamp, manualTrigger)
                    if (handled) return@runCatching
                }

                // 2. Fallback path: Direct GitHub gh-pages / Pages / Raw sync if ota-manifest.json isn't live yet
                fun fetchSmart(webPath: String, githubPath: String): String? {
                    if (rawGhPagesBase.isNotBlank()) {
                        val fromGhPages = downloadText("$rawGhPagesBase/$webPath?t=$stamp")
                        if (!fromGhPages.isNullOrBlank()) return fromGhPages
                    }
                    if (pagesBase.isNotBlank()) {
                        val fromPages = downloadText("$pagesBase/$webPath?t=$stamp")
                        if (!fromPages.isNullOrBlank()) return fromPages
                    }
                    if (rawMainBase.isNotBlank()) {
                        val fromRaw = downloadText("$rawMainBase/$githubPath?t=$stamp")
                        if (!fromRaw.isNullOrBlank()) return fromRaw
                    }
                    return downloadText("$vercelBase/$webPath?t=$stamp")
                }

                val remoteHtml = fetchSmart("index.html", "index.html")
                val remoteJs = fetchSmart("app.js", "public/app.js")

                if (remoteHtml.isNullOrBlank() || remoteJs.isNullOrBlank() ||
                    !remoteHtml.contains("ONEORA") || remoteJs.length < 5000
                ) {
                    if (manualTrigger) {
                        notifyWebUpdateStatus("error", "Could not reach GitHub update server. Try again in a moment.")
                    }
                    return@runCatching
                }

                val extraModules = mutableListOf(
                    "oneora-compat.js",
                    "i18n.js",
                    "pdf-office-pro.js",
                    "oneora-universal-reader.js",
                    "scanner-worker.js",
                    "daily-utilities.js",
                    "india-vault.js",
                    "pastel-tool-template.js",
                    "oneora-design-system.css",
                    "oneora-planner.js",
                    "oneora-money.js",
                    "oneora-khata.js",
                    "oneora-fin-calculators.js",
                    "oneora-social-tools.js",
                    "oneora-voice-helper.js",
                    "oneora-office-pro.js",
                    "oneora-utilities-safety.js",
                    "oneora-ai-extras.js",
                    "oneora-shell.js",
                    "oneora-onboarding.js",
                    "oneora-profile.js",
                    "oneora-db.js",
                    "oneora-monetization.js",
                    "oneora-smarthub.js",
                    "oneora-companion.js",
                    "admob-service.js",
                    "sw.js",
                    "icon.svg",
                    "manifest.json",
                    "version.json"
                )
                val assetRegex = Regex("""(?:src|href)=["']\.?/?(assets/[A-Za-z0-9._\-]+\.(?:js|css))["']""")
                assetRegex.findAll(remoteHtml).forEach { match ->
                    val assetPath = match.groupValues[1]
                    if (assetPath.isNotBlank() && !extraModules.contains(assetPath)) {
                        extraModules.add(assetPath)
                    }
                }
                val fetchedExtras = mutableMapOf<String, String>()
                for (mod in extraModules) {
                    val content = fetchSmart(mod, "public/$mod")
                    if (!content.isNullOrBlank()) {
                        fetchedExtras[mod] = content
                    }
                }

                val hashBuilder = StringBuilder("$remoteHtml\n---\n$remoteJs")
                for ((k, v) in fetchedExtras) {
                    hashBuilder.append("\n---$k---\n").append(v)
                }
                val remoteHash = sha256(hashBuilder.toString())
                val prefs = getSharedPreferences("oneora_ota", Context.MODE_PRIVATE)
                val savedHash = prefs.getString("ota_hash", null) ?: computeBundledHash()

                if (remoteHash == savedHash) {
                    handleAlreadyUpToDate(manualTrigger)
                    return@runCatching
                }

                val htmlTmp = File(otaDir, "index.html.tmp")
                val jsTmp = File(otaDir, "app.js.tmp")
                htmlTmp.writeText(remoteHtml, Charsets.UTF_8)
                jsTmp.writeText(remoteJs, Charsets.UTF_8)
                htmlTmp.renameTo(File(otaDir, "index.html"))
                jsTmp.renameTo(File(otaDir, "app.js"))

                for ((mod, content) in fetchedExtras) {
                    if (!isSafeRelativePath(mod)) continue
                    val targetMod = File(otaDir, mod)
                    targetMod.parentFile?.mkdirs()
                    val modTmp = File(otaDir, "$mod.tmp")
                    modTmp.parentFile?.mkdirs()
                    modTmp.writeText(content, Charsets.UTF_8)
                    modTmp.renameTo(targetMod)
                }

                prefs.edit().putString("ota_hash", remoteHash).apply()
                finishOtaInstallOnUiThread(manualTrigger, "latest")
            }.onFailure {
                if (manualTrigger) {
                    notifyWebUpdateStatus("error", "Update check failed. Please try again.")
                }
            }
        }
    }

    private fun isSafeRelativePath(relPath: String): Boolean {
        if (relPath.isBlank()) return false
        if (relPath.startsWith("/") || relPath.startsWith("\\")) return false
        if (relPath.contains("..") || relPath.contains("\\")) return false
        return true
    }

    private fun readManifestFileHashes(manifestJsonText: String?): Map<String, String> {
        if (manifestJsonText.isNullOrBlank()) return emptyMap()
        return runCatching {
            val obj = JSONObject(manifestJsonText)
            val filesObj = obj.optJSONObject("files") ?: return emptyMap()
            val map = mutableMapOf<String, String>()
            val keys = filesObj.keys()
            while (keys.hasNext()) {
                val key = keys.next()
                val entry = filesObj.opt(key)
                val hash = when (entry) {
                    is JSONObject -> entry.optString("sha256", "")
                    is String -> entry
                    else -> ""
                }
                if (hash.isNotBlank()) map[key] = hash
            }
            map
        }.getOrDefault(emptyMap())
    }

    private fun readBundledManifestText(): String? {
        return runCatching {
            assets.open("www/ota-manifest.json").bufferedReader(Charsets.UTF_8).use { it.readText() }
        }.getOrNull()
    }

    private fun applyManifestOtaUpdate(
        remoteManifestText: String,
        baseUrl: String,
        stamp: Long,
        manualTrigger: Boolean
    ): Boolean {
        val remoteJson = runCatching { JSONObject(remoteManifestText) }.getOrNull() ?: return false
        val remoteBuildHash = remoteJson.optString("buildHash", "")
        val remoteVersion = remoteJson.optString("version", BuildConfig.VERSION_NAME)
        val remoteFilesObj = remoteJson.optJSONObject("files") ?: return false
        if (remoteBuildHash.isBlank() || remoteFilesObj.length() == 0) return false

        val prefs = getSharedPreferences("oneora_ota", Context.MODE_PRIVATE)
        val bundledManifestText = readBundledManifestText()
        val bundledBuildHash = runCatching {
            bundledManifestText?.let { JSONObject(it).optString("buildHash", "") }
        }.getOrNull().orEmpty()
        val activeBuildHash = prefs.getString("ota_build_hash", null) ?: bundledBuildHash

        if (remoteBuildHash == activeBuildHash) {
            handleAlreadyUpToDate(manualTrigger)
            return true
        }

        // Build map of currently available local file hashes (bundled + verified OTA overrides)
        val localHashes = mutableMapOf<String, String>()
        localHashes.putAll(readManifestFileHashes(bundledManifestText))
        val activeOtaManifestFile = File(otaDir, "ota-manifest.json")
        val previousOtaHashes = if (activeOtaManifestFile.exists()) {
            readManifestFileHashes(runCatching { activeOtaManifestFile.readText(Charsets.UTF_8) }.getOrNull())
        } else {
            emptyMap()
        }
        for ((path, hash) in previousOtaHashes) {
            if (isSafeRelativePath(path) && File(otaDir, path).exists()) {
                localHashes[path] = hash
            }
        }

        val remoteEntries = mutableMapOf<String, String>()
        val keys = remoteFilesObj.keys()
        while (keys.hasNext()) {
            val relPath = keys.next()
            if (!isSafeRelativePath(relPath)) continue
            val item = remoteFilesObj.opt(relPath)
            val expectedHash = when (item) {
                is JSONObject -> item.optString("sha256", "")
                is String -> item
                else -> ""
            }
            if (expectedHash.isNotBlank()) {
                remoteEntries[relPath] = expectedHash
            }
        }
        if (!remoteEntries.containsKey("index.html") || !remoteEntries.containsKey("app.js")) {
            return false
        }

        val toDownload = remoteEntries.filter { (relPath, expectedHash) ->
            localHashes[relPath] != expectedHash
        }

        val stagingDir = File(filesDir, "ota_staging")
        runCatching { stagingDir.deleteRecursively() }
        stagingDir.mkdirs()

        for ((relPath, expectedHash) in toDownload) {
            val encodedPath = relPath.split("/").joinToString("/") { Uri.encode(it) }
            val bytes = downloadBytes("$baseUrl/$encodedPath?t=$stamp")
            if (bytes == null || bytes.isEmpty()) {
                runCatching { stagingDir.deleteRecursively() }
                if (manualTrigger) {
                    notifyWebUpdateStatus("error", "Update download interrupted ($relPath). Will retry automatically.")
                }
                return true
            }
            val actualHash = sha256Bytes(bytes)
            if (!actualHash.equals(expectedHash, ignoreCase = true)) {
                runCatching { stagingDir.deleteRecursively() }
                if (manualTrigger) {
                    notifyWebUpdateStatus("error", "Update integrity check failed ($relPath). Will retry shortly.")
                }
                return true
            }
            val stagedFile = File(stagingDir, relPath)
            stagedFile.parentFile?.mkdirs()
            FileOutputStream(stagedFile).use { it.write(bytes) }
        }

        // Commit staged files atomically into otaDir
        for (relPath in toDownload.keys) {
            val src = File(stagingDir, relPath)
            val dst = File(otaDir, relPath)
            dst.parentFile?.mkdirs()
            if (dst.exists()) dst.delete()
            if (!src.renameTo(dst)) {
                src.copyTo(dst, overwrite = true)
                src.delete()
            }
        }

        // Clean up any stale files from previous OTA updates that were removed in this release
        for (oldPath in previousOtaHashes.keys) {
            if (!remoteEntries.containsKey(oldPath) && isSafeRelativePath(oldPath)) {
                runCatching { File(otaDir, oldPath).delete() }
            }
        }

        File(otaDir, "ota-manifest.json").writeText(remoteManifestText, Charsets.UTF_8)
        runCatching { stagingDir.deleteRecursively() }

        prefs.edit()
            .putString("ota_build_hash", remoteBuildHash)
            .putString("ota_version", remoteVersion)
            .apply()

        finishOtaInstallOnUiThread(manualTrigger, remoteVersion)
        return true
    }

    private fun handleAlreadyUpToDate(manualTrigger: Boolean) {
        if (!manualTrigger) return
        if (otaUpdatePendingApply) {
            otaUpdatePendingApply = false
            runOnUiThread {
                Toast.makeText(
                    this@MainActivity,
                    "Applying latest ONEORA update...",
                    Toast.LENGTH_SHORT
                ).show()
                webView.clearCache(true)
                webView.reload()
            }
        } else {
            notifyWebUpdateStatus("uptodate", "ONEORA is already on the latest version!")
        }
    }

    private fun finishOtaInstallOnUiThread(manualTrigger: Boolean, versionLabel: String) {
        runOnUiThread {
            val isFreshLaunch = (System.currentTimeMillis() - appLaunchMs) < 15_000L
            if (manualTrigger || (isFreshLaunch && !isFileChooserActive)) {
                otaUpdatePendingApply = false
                Toast.makeText(
                    this@MainActivity,
                    "ONEORA updated ($versionLabel)! Loading latest version...",
                    Toast.LENGTH_SHORT
                ).show()
                webView.clearCache(true)
                webView.reload()
            } else {
                otaUpdatePendingApply = true
                Toast.makeText(
                    this@MainActivity,
                    "New ONEORA update ready! Tap Refresh.",
                    Toast.LENGTH_SHORT
                ).show()
                webView.evaluateJavascript(
                    "window.onOneoraUpdateReady && window.onOneoraUpdateReady();",
                    null
                )
            }
        }
    }

    private fun notifyWebUpdateStatus(status: String, message: String) {
        val s = JSONObject.quote(status)
        val m = JSONObject.quote(message)
        runOnUiThread {
            webView.evaluateJavascript(
                "window.onOneoraUpdateStatus && window.onOneoraUpdateStatus($s, $m);",
                null
            )
        }
    }

    private fun computeBundledHash(): String {
        return runCatching {
            val bundledHtml = assets.open("www/index.html").bufferedReader(Charsets.UTF_8).use { it.readText() }
            val bundledJs = assets.open("www/app.js").bufferedReader(Charsets.UTF_8).use { it.readText() }
            val sb = StringBuilder("$bundledHtml\n---\n$bundledJs")
            val extras = listOf(
                "oneora-compat.js",
                "i18n.js",
                "pdf-office-pro.js",
                "oneora-universal-reader.js",
                "scanner-worker.js",
                "daily-utilities.js",
                "india-vault.js",
                "pastel-tool-template.js",
                "oneora-design-system.css",
                "oneora-planner.js",
                "oneora-money.js",
                "oneora-khata.js",
                "oneora-fin-calculators.js",
                "oneora-social-tools.js",
                "oneora-voice-helper.js",
                "oneora-office-pro.js",
                "oneora-utilities-safety.js",
                "oneora-ai-extras.js",
                "oneora-shell.js",
                "oneora-onboarding.js",
                "oneora-profile.js",
                "oneora-db.js",
                "oneora-monetization.js",
                "oneora-smarthub.js",
                "oneora-companion.js",
                "admob-service.js",
                "sw.js",
                "icon.svg",
                "manifest.json",
                "version.json"
            )
            for (mod in extras) {
                runCatching {
                    val txt = assets.open("www/$mod").bufferedReader(Charsets.UTF_8).use { it.readText() }
                    sb.append("\n---$mod---\n").append(txt)
                }
            }
            sha256(sb.toString())
        }.getOrDefault("")
    }

    private fun downloadText(urlString: String): String? {
        val bytes = downloadBytes(urlString) ?: return null
        return runCatching { String(bytes, Charsets.UTF_8) }.getOrNull()
    }

    private fun downloadBytes(urlString: String): ByteArray? {
        var conn: HttpURLConnection? = null
        return try {
            conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
                connectTimeout = 10000
                readTimeout = 20000
                instanceFollowRedirects = true
                requestMethod = "GET"
                setRequestProperty("Cache-Control", "no-cache")
            }
            if (conn.responseCode != HttpURLConnection.HTTP_OK) return null
            conn.inputStream.use { it.readBytes() }
        } catch (_: Exception) {
            null
        } finally {
            conn?.disconnect()
        }
    }

    private fun sha256(input: String): String {
        return sha256Bytes(input.toByteArray(Charsets.UTF_8))
    }

    private fun sha256Bytes(bytes: ByteArray): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(bytes)
        return digest.joinToString("") { "%02x".format(it) }
    }

    private inner class LocalAndOtaPathHandler : WebViewAssetLoader.PathHandler {
        override fun handle(path: String): WebResourceResponse? {
            val rawPath = path.trimStart('/').trimEnd('/').ifEmpty { "index.html" }
            val cleanPath = when (rawPath.lowercase()) {
                "app" -> "index.html"
                "website", "about", "pricing", "privacy", "terms" -> "landing.html"
                else -> rawPath
            }
            if (cleanPath.contains("..")) return null

            // Stream externally opened phone documents (PDF, Word, Excel, PPT, CSV, TXT) directly from private cache
            if (cleanPath.startsWith("__external_doc__/") || cleanPath.startsWith("__external_pdf__/")) {
                val fileName = cleanPath
                    .removePrefix("__external_doc__/")
                    .removePrefix("__external_pdf__/")
                if (fileName.contains("/") || fileName.contains("\\") || fileName.isBlank()) return null
                val docFile = File(externalDocDir, fileName)
                if (docFile.exists() && docFile.isFile) {
                    val docHeaders = mapOf(
                        "Access-Control-Allow-Origin" to "*",
                        "Cache-Control" to "no-store"
                    )
                    val docMime = inferMimeFromExtension(fileName)
                    return runCatching {
                        WebResourceResponse(docMime, null, 200, "OK", docHeaders, FileInputStream(docFile))
                    }.getOrNull()
                }
                return null
            }

            val mimeType = when {
                cleanPath.endsWith(".html", true) -> "text/html"
                cleanPath.endsWith(".js", true) || cleanPath.endsWith(".mjs", true) -> "application/javascript"
                cleanPath.endsWith(".css", true) -> "text/css"
                cleanPath.endsWith(".json", true) -> "application/json"
                cleanPath.endsWith(".svg", true) -> "image/svg+xml"
                cleanPath.endsWith(".png", true) -> "image/png"
                cleanPath.endsWith(".jpg", true) || cleanPath.endsWith(".jpeg", true) -> "image/jpeg"
                cleanPath.endsWith(".webp", true) -> "image/webp"
                cleanPath.endsWith(".ico", true) -> "image/x-icon"
                cleanPath.endsWith(".woff2", true) -> "font/woff2"
                cleanPath.endsWith(".woff", true) -> "font/woff"
                cleanPath.endsWith(".ttf", true) -> "font/ttf"
                cleanPath.endsWith(".wasm", true) -> "application/wasm"
                else -> "application/octet-stream"
            }
            val isBinary = (mimeType.startsWith("image/") && mimeType != "image/svg+xml") ||
                mimeType.startsWith("font/") ||
                mimeType == "application/wasm" ||
                mimeType == "application/octet-stream"
            val encoding = if (isBinary) null else "UTF-8"
            val headers = mapOf(
                "Access-Control-Allow-Origin" to "*",
                "Cache-Control" to "no-cache"
            )

            val otaFile = File(otaDir, cleanPath)
            if (otaFile.exists() && otaFile.isFile && otaFile.length() > 0L) {
                return runCatching {
                    WebResourceResponse(mimeType, encoding, 200, "OK", headers, FileInputStream(otaFile))
                }.getOrNull()
            }

            return runCatching {
                val stream = assets.open("www/$cleanPath")
                WebResourceResponse(mimeType, encoding, 200, "OK", headers, stream)
            }.getOrNull()
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView.evaluateJavascript(
                    "(function(){ return typeof window.handleAndroidBackPress === 'function' ? window.handleAndroidBackPress() : false; })();"
                ) { result ->
                    if (result == "true") return@evaluateJavascript

                    if (webView.canGoBack()) {
                        webView.goBack()
                    } else {
                        val now = System.currentTimeMillis()
                        if (now - lastBackPressedMs < 2000) {
                            finish()
                        } else {
                            lastBackPressedMs = now
                            Toast.makeText(
                                this@MainActivity,
                                getString(R.string.press_back_again),
                                Toast.LENGTH_SHORT
                            ).show()
                        }
                    }
                }
            }
        })
    }

    private fun hasCameraPermission(): Boolean {
        return ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.CAMERA
        ) == PackageManager.PERMISSION_GRANTED
    }

    private fun hasAudioPermission(): Boolean {
        return ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED
    }

    private fun hasFineLocationPermission(): Boolean {
        return ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
    }

    private fun hasCoarseLocationPermission(): Boolean {
        return ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.ACCESS_COARSE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
    }

    private fun isDeviceLocationEnabledInternal(): Boolean {
        return runCatching {
            val lm = getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return false
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                lm.isLocationEnabled
            } else {
                lm.isProviderEnabled(LocationManager.GPS_PROVIDER) ||
                    lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
            }
        }.getOrDefault(false)
    }

    private fun locationToJson(loc: Location): String {
        val obj = JSONObject()
        obj.put("lat", loc.latitude)
        obj.put("lon", loc.longitude)
        if (loc.hasAccuracy()) obj.put("accuracy", loc.accuracy.toDouble())
        if (loc.hasAltitude()) obj.put("altitude", loc.altitude)
        if (loc.hasBearing()) obj.put("heading", loc.bearing.toDouble())
        if (loc.hasSpeed()) obj.put("speed", loc.speed.toDouble())
        obj.put("provider", loc.provider ?: "native")
        obj.put("time", loc.time)
        return obj.toString()
    }

    @SuppressLint("MissingPermission")
    private fun getBestLastKnownLocation(): Location? {
        if (!hasFineLocationPermission() && !hasCoarseLocationPermission()) return null
        val lm = getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return null
        val providers = mutableListOf<String>()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            providers.add(LocationManager.FUSED_PROVIDER)
        }
        providers.add(LocationManager.GPS_PROVIDER)
        providers.add(LocationManager.NETWORK_PROVIDER)
        providers.add(LocationManager.PASSIVE_PROVIDER)

        var best: Location? = null
        for (p in providers) {
            val loc = runCatching { lm.getLastKnownLocation(p) }.getOrNull() ?: continue
            if (best == null) {
                best = loc
            } else {
                val timeDelta = loc.time - best.time
                val isSignificantlyNewer = timeDelta > 60_000L
                val isSignificantlyOlder = timeDelta < -60_000L
                val isMoreAccurate = loc.hasAccuracy() && (!best.hasAccuracy() || loc.accuracy < best.accuracy)
                if (isSignificantlyNewer || (!isSignificantlyOlder && isMoreAccurate)) {
                    best = loc
                }
            }
        }
        return best
    }

    private fun dispatchNativeLocationToWeb(loc: Location) {
        val json = locationToJson(loc)
        runOnUiThread {
            if (::webView.isInitialized) {
                webView.evaluateJavascript(
                    "window.onOneoraNativeLocation && window.onOneoraNativeLocation($json);",
                    null
                )
            }
        }
    }

    @SuppressLint("MissingPermission")
    private fun startNativeLocationUpdatesInternal() {
        runOnUiThread {
            if (!hasFineLocationPermission() && !hasCoarseLocationPermission()) return@runOnUiThread
            stopNativeLocationUpdatesInternal()
            val lm = getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return@runOnUiThread

            getBestLastKnownLocation()?.let { dispatchNativeLocationToWeb(it) }

            val listener = object : LocationListener {
                override fun onLocationChanged(location: Location) {
                    dispatchNativeLocationToWeb(location)
                }

                @Deprecated("Deprecated in Android API 29")
                override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
                override fun onProviderEnabled(provider: String) {}
                override fun onProviderDisabled(provider: String) {}
            }
            nativeLocationListener = listener

            val candidates = mutableListOf<String>()
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                candidates.add(LocationManager.FUSED_PROVIDER)
            }
            candidates.add(LocationManager.NETWORK_PROVIDER)
            candidates.add(LocationManager.GPS_PROVIDER)

            val mainExec = ContextCompat.getMainExecutor(this@MainActivity)
            for (provider in candidates) {
                runCatching {
                    if (lm.allProviders.contains(provider) && lm.isProviderEnabled(provider)) {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                            val cancelSignal = android.os.CancellationSignal()
                            nativeLocationCancelSignals.add(cancelSignal)
                            lm.getCurrentLocation(
                                provider,
                                cancelSignal,
                                mainExec
                            ) { loc ->
                                if (loc != null) {
                                    dispatchNativeLocationToWeb(loc)
                                }
                            }
                        }
                        lm.requestLocationUpdates(provider, 500L, 0f, listener, Looper.getMainLooper())
                    }
                }
            }
        }
    }

    private fun stopNativeLocationUpdatesInternal() {
        val signals = nativeLocationCancelSignals.toList()
        nativeLocationCancelSignals.clear()
        signals.forEach { sig -> runCatching { sig.cancel() } }
        val listener = nativeLocationListener ?: return
        nativeLocationListener = null
        runCatching {
            val lm = getSystemService(Context.LOCATION_SERVICE) as? LocationManager
            lm?.removeUpdates(listener)
        }
    }

    private fun isNetworkAvailable(): Boolean {
        return runCatching {
            val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return false
            val network = cm.activeNetwork ?: return false
            val caps = cm.getNetworkCapabilities(network) ?: return false
            caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
        }.getOrDefault(false)
    }

    private fun grantUriPermissionsForIntent(intent: Intent, uri: Uri) {
        val flags = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
        val resolved = runCatching {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                packageManager.queryIntentActivities(
                    intent,
                    PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY.toLong())
                )
            } else {
                @Suppress("DEPRECATION")
                packageManager.queryIntentActivities(intent, PackageManager.MATCH_DEFAULT_ONLY)
            }
        }.getOrDefault(emptyList())

        for (info in resolved) {
            val pkg = info.activityInfo?.packageName ?: continue
            runCatching { grantUriPermission(pkg, uri, flags) }
        }
    }

    private fun buildDirectCameraIntent(uri: Uri): Intent {
        return Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
            putExtra(MediaStore.EXTRA_OUTPUT, uri)
            clipData = ClipData.newRawUri("scan_photo", uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
        }.also { intent ->
            grantUriPermissionsForIntent(intent, uri)
        }
    }

    private data class CameraOutputTarget(
        val uri: Uri,
        val filePath: String?,
        val isMediaStore: Boolean
    )

    private fun savePendingCameraState(target: CameraOutputTarget) {
        cameraPhotoUri = target.uri
        cameraPhotoFilePath = target.filePath
        cameraPhotoIsMediaStore = target.isMediaStore
        getSharedPreferences("oneora_cam_state", Context.MODE_PRIVATE)
            .edit()
            .putString("pending_uri", target.uri.toString())
            .putString("pending_path", target.filePath)
            .putBoolean("pending_is_mediastore", target.isMediaStore)
            .apply()
    }

    private fun clearPendingCameraState() {
        cameraPhotoUri = null
        cameraPhotoFilePath = null
        cameraPhotoIsMediaStore = false
        getSharedPreferences("oneora_cam_state", Context.MODE_PRIVATE)
            .edit()
            .remove("pending_uri")
            .remove("pending_path")
            .remove("pending_is_mediastore")
            .apply()
    }

    private fun launchFileAndCameraChooser(
        params: WebChromeClient.FileChooserParams,
        allowCamera: Boolean
    ) {
        clearPendingCameraState()
        isFileChooserActive = true

        // Direct camera capture (<input capture="environment">) — bypasses buggy OEM ACTION_CHOOSER wrappers!
        if (params.isCaptureEnabled && allowCamera) {
            val target = createCameraOutputUri()
            if (target != null) {
                savePendingCameraState(target)
                val captureIntent = buildDirectCameraIntent(target.uri)
                val launched = runCatching {
                    fileChooserLauncher.launch(captureIntent)
                    true
                }.getOrDefault(false)
                if (launched) return
                if (target.isMediaStore) {
                    runCatching { contentResolver.delete(target.uri, null, null) }
                }
                clearPendingCameraState()
            }
        }

        val extraIntents = mutableListOf<Intent>()
        val isMulti = params.mode == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE
        if (allowCamera && !isMulti) {
            createCameraOutputUri()?.let { target ->
                savePendingCameraState(target)
                val captureIntent = buildDirectCameraIntent(target.uri)
                extraIntents.add(captureIntent)
            }
        }

        val contentIntent = Intent(Intent.ACTION_GET_CONTENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            val validTypes = params.acceptTypes
                .flatMap { it.split(",") }
                .map { it.trim() }
                .filter { it.isNotEmpty() }

            if (validTypes.size == 1 && !validTypes[0].startsWith(".")) {
                type = validTypes[0]
            } else {
                type = "*/*"
                val mimeTypes = validTypes.mapNotNull { mapAcceptToMime(it) }.distinct()
                if (mimeTypes.isNotEmpty()) {
                    putExtra(Intent.EXTRA_MIME_TYPES, mimeTypes.toTypedArray())
                }
            }

            if (isMulti) {
                putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
            }
        }

        val chooserIntent = Intent(Intent.ACTION_CHOOSER).apply {
            putExtra(Intent.EXTRA_INTENT, contentIntent)
            putExtra(Intent.EXTRA_TITLE, "Select File or Capture")
            if (extraIntents.isNotEmpty()) {
                putExtra(Intent.EXTRA_INITIAL_INTENTS, extraIntents.toTypedArray())
            }
        }

        try {
            fileChooserLauncher.launch(chooserIntent)
        } catch (e: Exception) {
            isFileChooserActive = false
            if (cameraPhotoIsMediaStore && cameraPhotoUri != null) {
                runCatching { contentResolver.delete(cameraPhotoUri!!, null, null) }
            }
            clearPendingCameraState()
            filePathCallback?.onReceiveValue(null)
            filePathCallback = null
            Toast.makeText(this, "Could not open file picker", Toast.LENGTH_SHORT).show()
        }
    }

    private fun mapAcceptToMime(raw: String): String? {
        return when (raw.lowercase()) {
            ".pdf" -> "application/pdf"
            ".doc" -> "application/msword"
            ".docx" -> "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            ".rtf" -> "application/rtf"
            ".txt" -> "text/plain"
            ".xlsx" -> "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            ".xls" -> "application/vnd.ms-excel"
            ".csv" -> "text/csv"
            ".ods" -> "application/vnd.oasis.opendocument.spreadsheet"
            ".ppt" -> "application/vnd.ms-powerpoint"
            ".pptx" -> "application/vnd.openxmlformats-officedocument.presentationml.presentation"
            ".zip" -> "application/zip"
            ".jpg", ".jpeg" -> "image/jpeg"
            ".png" -> "image/png"
            ".webp" -> "image/webp"
            ".gif" -> "image/gif"
            ".bmp" -> "image/bmp"
            else -> if (raw.contains("/")) raw else null
        }
    }

    /**
     * Creates a camera output URI that NEVER triggers the Oppo/Realme/Vivo/Xiaomi/Samsung
     * "Out of space" OEM camera error:
     * - Android 10+ (API 29+): uses MediaStore.Images.Media.EXTERNAL_CONTENT_URI (shared storage,
     *   zero runtime storage permissions needed, full free-space visibility for OEM Camera apps).
     * - Android 7-9 (API 24-28) or fallback: uses app-specific Pictures/ or files/ directory via
     *   FileProvider WITHOUT pre-creating a 0-byte file and NEVER using cacheDir/externalCacheDir.
     */
    private fun createCameraOutputUri(): CameraOutputTarget? {
        val stamp = System.currentTimeMillis()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val mediaUri = runCatching {
                val values = ContentValues().apply {
                    put(MediaStore.Images.Media.DISPLAY_NAME, "ONEORA_scan_$stamp.jpg")
                    put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
                    put(MediaStore.Images.Media.RELATIVE_PATH, "${Environment.DIRECTORY_PICTURES}/ONEORA Scans")
                }
                contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
            }.getOrNull()
            if (mediaUri != null) {
                return CameraOutputTarget(mediaUri, null, isMediaStore = true)
            }
        }

        val candidates = listOfNotNull(
            getExternalFilesDir(Environment.DIRECTORY_PICTURES),
            File(filesDir, "captures")
        )
        for (dir in candidates) {
            val target = runCatching {
                dir.mkdirs()
                val imageFile = File(dir, "scan_$stamp.jpg")
                // Do NOT call imageFile.createNewFile() — OEM cameras treat pre-created 0-byte files as quota errors
                val uri = FileProvider.getUriForFile(this, "${packageName}.fileprovider", imageFile)
                CameraOutputTarget(uri, imageFile.absolutePath, isMediaStore = false)
            }.getOrNull()
            if (target != null) return target
        }
        return null
    }

    private fun isLowRamDevice(): Boolean {
        return runCatching {
            val am = getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager ?: return false
            val memInfo = ActivityManager.MemoryInfo()
            am.getMemoryInfo(memInfo)
            val totalGb = memInfo.totalMem / (1024.0 * 1024.0 * 1024.0)
            am.isLowRamDevice || totalGb <= 4.5
        }.getOrDefault(false)
    }

    /**
     * Downscales high-megapixel (48MP-108MP) camera photos natively to <= 1800px (low-RAM) or 2200px,
     * applies EXIF rotation upright, writes a lightweight ~350KB JPEG to filesDir/scan_ready/,
     * and deletes the temporary MediaStore capture so Gallery stays clean and WebView never OOMs.
     */
    private fun prepareWebSafeImageUri(rawUri: Uri, deleteSourceMediaStore: Boolean): Uri {
        val maxEdge = if (isLowRamDevice()) 2048 else 3200
        return runCatching {
            // 1. Read dimensions only (0 KB bitmap RAM)
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            contentResolver.openInputStream(rawUri)?.use { input ->
                BitmapFactory.decodeStream(input, null, bounds)
            }
            val srcW = bounds.outWidth
            val srcH = bounds.outHeight
            if (srcW <= 0 || srcH <= 0) {
                return rawUri
            }

            // 2. Read EXIF orientation + preserve GPS/Date EXIF tags safely (built-in API 24+)
            var orientation = ExifInterface.ORIENTATION_NORMAL
            val gpsTagNames = listOf(
                ExifInterface.TAG_GPS_LATITUDE,
                ExifInterface.TAG_GPS_LATITUDE_REF,
                ExifInterface.TAG_GPS_LONGITUDE,
                ExifInterface.TAG_GPS_LONGITUDE_REF,
                ExifInterface.TAG_GPS_ALTITUDE,
                ExifInterface.TAG_GPS_ALTITUDE_REF,
                ExifInterface.TAG_GPS_DATESTAMP,
                ExifInterface.TAG_GPS_TIMESTAMP,
                ExifInterface.TAG_DATETIME
            )
            val preservedTags = mutableMapOf<String, String>()
            runCatching {
                contentResolver.openInputStream(rawUri)?.use { input ->
                    val srcExif = ExifInterface(input)
                    orientation = srcExif.getAttributeInt(
                        ExifInterface.TAG_ORIENTATION,
                        ExifInterface.ORIENTATION_NORMAL
                    )
                    for (tag in gpsTagNames) {
                        srcExif.getAttribute(tag)?.let { v ->
                            if (v.isNotEmpty()) preservedTags[tag] = v
                        }
                    }
                }
            }

            // 3. Calculate power-of-2 inSampleSize to stay well within low-RAM limits
            var inSampleSize = 1
            val longest = maxOf(srcW, srcH)
            while ((longest / (inSampleSize * 2)) >= maxEdge) {
                inSampleSize *= 2
            }

            val decodeOpts = BitmapFactory.Options().apply {
                this.inSampleSize = inSampleSize
                inPreferredConfig = Bitmap.Config.ARGB_8888
            }
            val decoded = contentResolver.openInputStream(rawUri)?.use { input ->
                BitmapFactory.decodeStream(input, null, decodeOpts)
            } ?: return rawUri

            // 4. Apply exact scale (<= maxEdge) + EXIF rotation in a single transform pass
            val matrix = Matrix()
            val curLong = maxOf(decoded.width, decoded.height)
            if (curLong > maxEdge) {
                val scale = maxEdge.toFloat() / curLong.toFloat()
                matrix.postScale(scale, scale)
            }
            when (orientation) {
                ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
                ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
                ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
                ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.postScale(-1f, 1f)
                ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.postScale(1f, -1f)
                ExifInterface.ORIENTATION_TRANSPOSE -> {
                    matrix.postRotate(90f)
                    matrix.postScale(-1f, 1f)
                }
                ExifInterface.ORIENTATION_TRANSVERSE -> {
                    matrix.postRotate(270f)
                    matrix.postScale(-1f, 1f)
                }
            }

            val finalBitmap = if (!matrix.isIdentity) {
                val transformed = Bitmap.createBitmap(
                    decoded, 0, 0, decoded.width, decoded.height, matrix, true
                )
                if (transformed !== decoded) decoded.recycle()
                transformed
            } else {
                decoded
            }

            scanReadyDir.mkdirs()
            val outFile = File(scanReadyDir, "scan_${System.currentTimeMillis()}.jpg")
            FileOutputStream(outFile).use { fos ->
                finalBitmap.compress(Bitmap.CompressFormat.JPEG, 90, fos)
                fos.flush()
            }
            finalBitmap.recycle()

            if (outFile.exists() && outFile.length() > 0L) {
                if (preservedTags.isNotEmpty()) {
                    runCatching {
                        val dstExif = ExifInterface(outFile.absolutePath)
                        for ((k, v) in preservedTags) {
                            dstExif.setAttribute(k, v)
                        }
                        dstExif.saveAttributes()
                    }
                }
                if (deleteSourceMediaStore) {
                    runCatching { contentResolver.delete(rawUri, null, null) }
                }
                FileProvider.getUriForFile(this, "${packageName}.fileprovider", outFile)
            } else {
                rawUri
            }
        }.getOrDefault(rawUri)
    }

    inner class AndroidBridge {

        @JavascriptInterface
        fun isAndroidApp(): Boolean = true

        @JavascriptInterface
        fun getAppVersion(): String = BuildConfig.VERSION_NAME

        @JavascriptInterface
        fun shareText(title: String, text: String) {
            runOnUiThread {
                runCatching {
                    val sendIntent = Intent(Intent.ACTION_SEND).apply {
                        type = "text/plain"
                        putExtra(Intent.EXTRA_SUBJECT, title)
                        putExtra(Intent.EXTRA_TEXT, text)
                    }
                    startActivity(Intent.createChooser(sendIntent, title))
                }
            }
        }

        @JavascriptInterface
        fun saveBase64File(base64Data: String, fileName: String, mimeType: String) {
            ioExecutor.execute {
                try {
                    val cleanBase64 = base64Data.substringAfter("base64,", base64Data)
                    val bytes = Base64.decode(cleanBase64, Base64.DEFAULT)
                    val safeName = fileName.replace(Regex("[^a-zA-Z0-9._\\- ]"), "_")
                        .ifBlank { "ONEORA_${System.currentTimeMillis()}.pdf" }
                    val safeMime = mimeType.ifBlank { "application/octet-stream" }

                    val savedUri: Uri? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val values = ContentValues().apply {
                            put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                            put(MediaStore.Downloads.MIME_TYPE, safeMime)
                            put(MediaStore.Downloads.RELATIVE_PATH, "${Environment.DIRECTORY_DOWNLOADS}/ONEORA")
                            put(MediaStore.Downloads.IS_PENDING, 1)
                        }
                        val resolver = contentResolver
                        val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                        if (uri != null) {
                            resolver.openOutputStream(uri)?.use { out ->
                                out.write(bytes)
                                out.flush()
                            }
                            values.clear()
                            values.put(MediaStore.Downloads.IS_PENDING, 0)
                            resolver.update(uri, values, null, null)
                        }
                        uri
                    } else {
                        val baseDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                        val folder = File(baseDir, "ONEORA").apply { mkdirs() }
                        val outFile = File(folder, safeName)
                        FileOutputStream(outFile).use { it.write(bytes) }
                        FileProvider.getUriForFile(
                            this@MainActivity,
                            "${packageName}.fileprovider",
                            outFile
                        )
                    }

                    runOnUiThread {
                        Toast.makeText(
                            this@MainActivity,
                            "Saved to Downloads/ONEORA/$safeName",
                            Toast.LENGTH_LONG
                        ).show()
                        val quoted = JSONObject.quote(safeName)
                        webView.evaluateJavascript(
                            "window.onAndroidDownloadSuccess && window.onAndroidDownloadSuccess($quoted);",
                            null
                        )
                        if (savedUri != null && safeMime == "application/pdf") {
                            val openIntent = Intent(Intent.ACTION_VIEW).apply {
                                setDataAndType(savedUri, safeMime)
                                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                            }
                            if (openIntent.resolveActivity(packageManager) != null) {
                                // Keep download smooth without hijacking multi-file exports
                            }
                        }
                    }
                } catch (e: Exception) {
                    runOnUiThread {
                        Toast.makeText(
                            this@MainActivity,
                            "Save failed: ${e.localizedMessage ?: "Unknown error"}",
                            Toast.LENGTH_LONG
                        ).show()
                        val quotedErr = JSONObject.quote(e.localizedMessage ?: "Save failed")
                        webView.evaluateJavascript(
                            "window.onAndroidDownloadError && window.onAndroidDownloadError($quotedErr);",
                            null
                        )
                    }
                }
            }
        }

        @JavascriptInterface
        fun beginChunkedFileSave(token: String?, fileName: String?, mimeType: String?): Boolean {
            val safeToken = token?.replace(Regex("[^a-zA-Z0-9_\\-]"), "")?.take(48).orEmpty()
            if (safeToken.isBlank()) return false
            return runCatching {
                val dir = File(cacheDir, "chunked_saves").apply { mkdirs() }
                val f = File(dir, "$safeToken.tmp")
                if (f.exists()) f.delete()
                f.createNewFile()
                chunkedSaveFiles[safeToken] = f
                true
            }.getOrDefault(false)
        }

        @JavascriptInterface
        fun appendChunkedFileSave(token: String?, base64Chunk: String?): Boolean {
            val safeToken = token?.replace(Regex("[^a-zA-Z0-9_\\-]"), "")?.take(48).orEmpty()
            val f = chunkedSaveFiles[safeToken] ?: return false
            if (base64Chunk.isNullOrEmpty()) return true
            return runCatching {
                val bytes = Base64.decode(base64Chunk, Base64.DEFAULT)
                FileOutputStream(f, true).use { out ->
                    out.write(bytes)
                }
                true
            }.getOrDefault(false)
        }

        @JavascriptInterface
        fun finishChunkedFileSave(token: String?, fileName: String?, mimeType: String?) {
            val safeToken = token?.replace(Regex("[^a-zA-Z0-9_\\-]"), "")?.take(48).orEmpty()
            val tempFile = chunkedSaveFiles.remove(safeToken) ?: return
            ioExecutor.execute {
                try {
                    val safeName = (fileName ?: "ONEORA_${System.currentTimeMillis()}.bin")
                        .replace(Regex("[^a-zA-Z0-9._\\- ]"), "_")
                        .ifBlank { "ONEORA_${System.currentTimeMillis()}.pdf" }
                    val safeMime = mimeType?.ifBlank { "application/octet-stream" } ?: "application/octet-stream"

                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val values = ContentValues().apply {
                            put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                            put(MediaStore.Downloads.MIME_TYPE, safeMime)
                            put(MediaStore.Downloads.RELATIVE_PATH, "${Environment.DIRECTORY_DOWNLOADS}/ONEORA")
                            put(MediaStore.Downloads.IS_PENDING, 1)
                        }
                        val resolver = contentResolver
                        val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                        if (uri != null) {
                            resolver.openOutputStream(uri)?.use { out ->
                                FileInputStream(tempFile).use { input ->
                                    input.copyTo(out, 65536)
                                    out.flush()
                                }
                            }
                            values.clear()
                            values.put(MediaStore.Downloads.IS_PENDING, 0)
                            resolver.update(uri, values, null, null)
                        }
                    } else {
                        val baseDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                        val folder = File(baseDir, "ONEORA").apply { mkdirs() }
                        val outFile = File(folder, safeName)
                        FileInputStream(tempFile).use { input ->
                            FileOutputStream(outFile).use { out ->
                                input.copyTo(out, 65536)
                                out.flush()
                            }
                        }
                    }

                    runOnUiThread {
                        Toast.makeText(
                            this@MainActivity,
                            "Saved to Downloads/ONEORA/$safeName",
                            Toast.LENGTH_LONG
                        ).show()
                        val quoted = JSONObject.quote(safeName)
                        webView.evaluateJavascript(
                            "window.onAndroidDownloadSuccess && window.onAndroidDownloadSuccess($quoted);",
                            null
                        )
                    }
                } catch (e: Exception) {
                    runOnUiThread {
                        Toast.makeText(
                            this@MainActivity,
                            "Save failed: ${e.localizedMessage ?: "Unknown error"}",
                            Toast.LENGTH_LONG
                        ).show()
                        val quotedErr = JSONObject.quote(e.localizedMessage ?: "Save failed")
                        webView.evaluateJavascript(
                            "window.onAndroidDownloadError && window.onAndroidDownloadError($quotedErr);",
                            null
                        )
                    }
                } finally {
                    runCatching { tempFile.delete() }
                }
            }
        }

        @JavascriptInterface
        fun isBiometricAvailable(): Boolean {
            val bm = BiometricManager.from(this@MainActivity)
            val canAuth = bm.canAuthenticate(
                BiometricManager.Authenticators.BIOMETRIC_WEAK or
                BiometricManager.Authenticators.DEVICE_CREDENTIAL
            )
            return canAuth == BiometricManager.BIOMETRIC_SUCCESS
        }

        @JavascriptInterface
        fun authenticateBiometric(title: String, subtitle: String) {
            runOnUiThread {
                try {
                    val executor = ContextCompat.getMainExecutor(this@MainActivity)
                    val prompt = BiometricPrompt(
                        this@MainActivity,
                        executor,
                        object : BiometricPrompt.AuthenticationCallback() {
                            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                                webView.evaluateJavascript(
                                    "window.onAndroidBiometricResult && window.onAndroidBiometricResult(true, '');",
                                    null
                                )
                            }

                            override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                                val quoted = JSONObject.quote(errString.toString())
                                webView.evaluateJavascript(
                                    "window.onAndroidBiometricResult && window.onAndroidBiometricResult(false, $quoted);",
                                    null
                                )
                            }

                            override fun onAuthenticationFailed() {
                                // Let user retry via system biometric sheet
                            }
                        }
                    )
                    val info = BiometricPrompt.PromptInfo.Builder()
                        .setTitle(title.ifBlank { "Unlock Document Center" })
                        .setSubtitle(subtitle.ifBlank { "Verify your identity to access private files" })
                        .setAllowedAuthenticators(
                            BiometricManager.Authenticators.BIOMETRIC_WEAK or
                            BiometricManager.Authenticators.DEVICE_CREDENTIAL
                        )
                        .build()
                    prompt.authenticate(info)
                } catch (e: Exception) {
                    val quoted = JSONObject.quote(e.localizedMessage ?: "Biometric unavailable")
                    webView.evaluateJavascript(
                        "window.onAndroidBiometricResult && window.onAndroidBiometricResult(false, $quoted);",
                        null
                    )
                }
            }
        }

        @JavascriptInterface
        fun shareBase64File(base64Data: String, fileName: String, mimeType: String) {
            ioExecutor.execute {
                try {
                    val cleanBase64 = base64Data.substringAfter("base64,", base64Data)
                    val bytes = Base64.decode(cleanBase64, Base64.DEFAULT)
                    val safeName = fileName.replace(Regex("[^a-zA-Z0-9._\\- ]"), "_")
                        .ifBlank { "ONEORA_Share.pdf" }
                    val safeMime = mimeType.ifBlank { "application/octet-stream" }
                    val shareDir = File(cacheDir, "captures").apply { mkdirs() }
                    val outFile = File(shareDir, safeName)
                    FileOutputStream(outFile).use { it.write(bytes) }

                    val uri = FileProvider.getUriForFile(
                        this@MainActivity,
                        "${packageName}.fileprovider",
                        outFile
                    )

                    runOnUiThread {
                        val shareIntent = Intent(Intent.ACTION_SEND).apply {
                            type = safeMime
                            putExtra(Intent.EXTRA_STREAM, uri)
                            putExtra(Intent.EXTRA_SUBJECT, safeName)
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        }
                        startActivity(Intent.createChooser(shareIntent, "Share via ONEORA"))
                    }
                } catch (e: Exception) {
                    runOnUiThread {
                        Toast.makeText(
                            this@MainActivity,
                            "Share failed: ${e.localizedMessage ?: "Unknown error"}",
                            Toast.LENGTH_SHORT
                        ).show()
                    }
                }
            }
        }

        @JavascriptInterface
        fun checkForUpdateNow() {
            checkForOtaUpdateAsync(manualTrigger = true)
        }

        @JavascriptInterface
        fun reloadApp() {
            otaUpdatePendingApply = false
            runOnUiThread {
                webView.clearCache(true)
                webView.reload()
            }
        }

        @JavascriptInterface
        fun getPendingExternalDoc(): String {
            val url = pendingExternalDocUrl ?: return ""
            val name = pendingExternalDocName ?: "Document"
            val mime = pendingExternalDocMime ?: inferMimeFromExtension(name)
            pendingExternalDocUrl = null
            pendingExternalDocName = null
            pendingExternalDocMime = null
            return JSONObject().put("url", url).put("name", name).put("mime", mime).toString()
        }

        @JavascriptInterface
        fun getPendingExternalPdf(): String {
            return getPendingExternalDoc()
        }

        @JavascriptInterface
        fun getPendingExternalMultiDocs(): String {
            val json = pendingExternalMultiDocsJson ?: return ""
            pendingExternalMultiDocsJson = null
            return json
        }

        @JavascriptInterface
        fun getPendingShortcutTool(): String {
            val tool = pendingShortcutTool ?: return ""
            pendingShortcutTool = null
            return tool
        }

        @JavascriptInterface
        fun getPendingShortcutNoteId(): String {
            val id = pendingShortcutNoteId ?: return ""
            pendingShortcutNoteId = null
            return id
        }

        @JavascriptInterface
        fun printDocument(jobName: String) {
            runOnUiThread {
                runCatching {
                    val pm = getSystemService(Context.PRINT_SERVICE) as PrintManager
                    val cleanJob = jobName.ifBlank { "ONEORA Document" }
                    val adapter = webView.createPrintDocumentAdapter(cleanJob)
                    pm.print(cleanJob, adapter, PrintAttributes.Builder().build())
                }.onFailure {
                    Toast.makeText(this@MainActivity, "Print service unavailable on this device.", Toast.LENGTH_SHORT).show()
                }
            }
        }

        @JavascriptInterface
        fun openPlayStorePage() {
            runOnUiThread {
                val pkg = packageName
                val marketIntent = Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=$pkg"))
                runCatching {
                    startActivity(marketIntent)
                }.onFailure {
                    runCatching {
                        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=$pkg")))
                    }
                }
            }
        }

        @JavascriptInterface
        fun requestInAppReview() {
            runOnUiThread {
                runCatching {
                    val manager = ReviewManagerFactory.create(this@MainActivity)
                    val request = manager.requestReviewFlow()
                    request.addOnCompleteListener { task ->
                        if (task.isSuccessful) {
                            val reviewInfo = task.result
                            runCatching {
                                manager.launchReviewFlow(this@MainActivity, reviewInfo)
                            }
                        }
                        // If Play chooses not to show the review dialog, do nothing per Play policy.
                    }
                }
            }
        }

        @JavascriptInterface
        fun getDeviceModel(): String {
            return runCatching {
                val mfg = Build.MANUFACTURER?.trim().orEmpty()
                val mdl = Build.MODEL?.trim().orEmpty()
                if (mdl.startsWith(mfg, ignoreCase = true)) mdl else "$mfg $mdl".trim()
            }.getOrDefault("Android Device")
        }

        @JavascriptInterface
        fun getAndroidVersion(): String {
            return runCatching {
                "Android ${Build.VERSION.RELEASE} (SDK ${Build.VERSION.SDK_INT})"
            }.getOrDefault("Android")
        }

        @JavascriptInterface
        fun hasCameraPermission(): Boolean {
            return runCatching {
                this@MainActivity.hasCameraPermission()
            }.getOrDefault(false)
        }

        @JavascriptInterface
        fun hasMicPermission(): Boolean {
            return runCatching {
                this@MainActivity.hasAudioPermission()
            }.getOrDefault(false)
        }

        @JavascriptInterface
        fun shouldShowPermissionRationale(kind: String): Boolean {
            return runCatching {
                when (kind.trim().lowercase()) {
                    "camera" -> ActivityCompat.shouldShowRequestPermissionRationale(this@MainActivity, Manifest.permission.CAMERA)
                    "microphone", "mic" -> ActivityCompat.shouldShowRequestPermissionRationale(this@MainActivity, Manifest.permission.RECORD_AUDIO)
                    "location" -> ActivityCompat.shouldShowRequestPermissionRationale(this@MainActivity, Manifest.permission.ACCESS_FINE_LOCATION) ||
                        ActivityCompat.shouldShowRequestPermissionRationale(this@MainActivity, Manifest.permission.ACCESS_COARSE_LOCATION)
                    "notifications" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        ActivityCompat.shouldShowRequestPermissionRationale(this@MainActivity, Manifest.permission.POST_NOTIFICATIONS)
                    } else false
                    else -> false
                }
            }.getOrDefault(false)
        }

        @JavascriptInterface
        fun getPendingRecoveredScanUrl(): String {
            val camPrefs = getSharedPreferences("oneora_cam_state", Context.MODE_PRIVATE)
            val url = pendingRecoveredScanUrl ?: camPrefs.getString("pending_recovered_scan_url", null) ?: return ""
            pendingRecoveredScanUrl = null
            camPrefs.edit().remove("pending_recovered_scan_url").apply()
            return url
        }

        @JavascriptInterface
        fun scheduleReminder(title: String, body: String, triggerAtMillis: Long) {
            scheduleReminder("rem_${System.currentTimeMillis()}", title, body, triggerAtMillis, "none", "")
        }

        @JavascriptInterface
        fun scheduleReminder(id: String, title: String, body: String, triggerAtMillis: Long) {
            scheduleReminder(id, title, body, triggerAtMillis, "none", "")
        }

        @JavascriptInterface
        fun scheduleReminder(id: String, title: String, body: String, triggerAtMillis: Long, repeat: String) {
            scheduleReminder(id, title, body, triggerAtMillis, repeat, "")
        }

        @JavascriptInterface
        fun scheduleReminder(id: String, title: String, body: String, triggerAtMillis: Long, repeat: String, noteId: String) {
            runCatching {
                ReminderReceiver.scheduleReminder(
                    this@MainActivity,
                    id.ifBlank { "rem_${System.currentTimeMillis()}" },
                    title.ifBlank { "ONEORA Reminder" },
                    body.ifBlank { "Scheduled reminder from ONEORA" },
                    triggerAtMillis,
                    repeat.ifBlank { "none" },
                    noteId
                )
            }
        }

        @JavascriptInterface
        fun requestNotificationPermission() {
            runOnUiThread {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    val granted = ContextCompat.checkSelfPermission(
                        this@MainActivity,
                        Manifest.permission.POST_NOTIFICATIONS
                    ) == PackageManager.PERMISSION_GRANTED
                    if (granted) {
                        if (!NotificationManagerCompat.from(this@MainActivity).areNotificationsEnabled()) {
                            openNotificationSettings()
                        } else if (::webView.isInitialized && hasLoadedOnce) {
                            webView.evaluateJavascript(
                                "window.dispatchEvent(new CustomEvent('oneora:notifperm', { detail: { granted: true } }));",
                                null
                            )
                        }
                        return@runOnUiThread
                    }
                    val askedBefore = getSharedPreferences("oneora_notif_prefs", Context.MODE_PRIVATE)
                        .getBoolean("asked_once", false)
                    val showRationale = ActivityCompat.shouldShowRequestPermissionRationale(
                        this@MainActivity,
                        Manifest.permission.POST_NOTIFICATIONS
                    )
                    if (askedBefore && !showRationale) {
                        openNotificationSettings()
                    } else {
                        requestNotificationPermissionIfNeeded()
                    }
                } else {
                    if (!NotificationManagerCompat.from(this@MainActivity).areNotificationsEnabled()) {
                        openNotificationSettings()
                    }
                }
            }
        }

        @JavascriptInterface
        fun hasAskedNotificationPermission(): Boolean {
            return getSharedPreferences("oneora_notif_prefs", Context.MODE_PRIVATE)
                .getBoolean("asked_once", false)
        }

        @JavascriptInterface
        fun shouldShowNotificationRationale(): Boolean {
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                ActivityCompat.shouldShowRequestPermissionRationale(
                    this@MainActivity,
                    Manifest.permission.POST_NOTIFICATIONS
                )
            } else {
                false
            }
        }

        @JavascriptInterface
        fun areNotificationsEnabled(): Boolean {
            return runCatching {
                val notifOn = NotificationManagerCompat.from(this@MainActivity).areNotificationsEnabled()
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    notifOn && ContextCompat.checkSelfPermission(
                        this@MainActivity,
                        Manifest.permission.POST_NOTIFICATIONS
                    ) == PackageManager.PERMISSION_GRANTED
                } else {
                    notifOn
                }
            }.getOrDefault(false)
        }

        @JavascriptInterface
        fun canScheduleExactAlarms(): Boolean {
            return ReminderReceiver.canScheduleExactAlarms(this@MainActivity)
        }

        @JavascriptInterface
        fun openExactAlarmSettings() {
            runOnUiThread {
                runCatching {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                            data = Uri.parse("package:$packageName")
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        startActivity(intent)
                    } else {
                        openNotificationSettings()
                    }
                }.onFailure {
                    openNotificationSettings()
                }
            }
        }

        @JavascriptInterface
        fun isIgnoringBatteryOptimizations(): Boolean {
            return runCatching {
                val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return true
                pm.isIgnoringBatteryOptimizations(packageName)
            }.getOrDefault(true)
        }

        @JavascriptInterface
        fun requestIgnoreBatteryOptimizations() {
            // Play-policy safe: open standard App Info settings instead of requesting restricted battery exemption
            openAppSettings()
        }

        @JavascriptInterface
        fun openNotificationSettings() {
            runOnUiThread {
                runCatching {
                    val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
                            putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                        }
                    } else {
                        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                            data = Uri.parse("package:$packageName")
                        }
                    }
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    startActivity(intent)
                }.onFailure {
                    Toast.makeText(this@MainActivity, "Open Settings -> Apps -> ONEORA -> Notifications", Toast.LENGTH_LONG).show()
                }
            }
        }

        @JavascriptInterface
        fun sendTestNotification() {
            runOnUiThread {
                if (!areNotificationsEnabled()) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        requestNotificationPermissionIfNeeded()
                    }
                    Toast.makeText(
                        this@MainActivity,
                        "Allow ONEORA notifications first, then tap Test Alert again.",
                        Toast.LENGTH_LONG
                    ).show()
                    return@runOnUiThread
                }
                ReminderReceiver.showTestNotification(this@MainActivity)
                Toast.makeText(this@MainActivity, "Test notification sent!", Toast.LENGTH_SHORT).show()
            }
        }

        @JavascriptInterface
        fun sendDelayedTestAlarm() {
            runOnUiThread {
                if (!areNotificationsEnabled()) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        requestNotificationPermissionIfNeeded()
                    }
                    Toast.makeText(
                        this@MainActivity,
                        "Allow ONEORA notifications first, then try 10s Test Alarm.",
                        Toast.LENGTH_LONG
                    ).show()
                    return@runOnUiThread
                }
                ReminderReceiver.scheduleTestIn10Seconds(this@MainActivity)
                Toast.makeText(
                    this@MainActivity,
                    "10-second background test alarm set! You can close the app or lock screen to test.",
                    Toast.LENGTH_LONG
                ).show()
            }
        }

        @JavascriptInterface
        fun cancelReminder(id: String) {
            if (id.isBlank()) return
            runCatching {
                ReminderReceiver.cancelReminder(this@MainActivity, id)
            }
        }

        @JavascriptInterface
        fun toggleFlashlight(): Boolean {
            return runCatching {
                val cm = getSystemService(Context.CAMERA_SERVICE) as CameraManager
                val cameraId = cm.cameraIdList.firstOrNull { cid ->
                    val chars = cm.getCameraCharacteristics(cid)
                    chars.get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
                } ?: return false
                val nextState = !isFlashlightOn
                cm.setTorchMode(cameraId, nextState)
                isFlashlightOn = nextState
                nextState
            }.getOrDefault(false)
        }

        @JavascriptInterface
        fun openSystemAlarm() {
            runOnUiThread {
                val intent = Intent(AlarmClock.ACTION_SHOW_ALARMS).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                runCatching {
                    startActivity(intent)
                }.onFailure {
                    Toast.makeText(this@MainActivity, "Clock app unavailable on this device.", Toast.LENGTH_SHORT).show()
                }
            }
        }

        @JavascriptInterface
        fun getMonetizationStatusJson(): String {
            return billingManager.getStatusJson()
        }

        @JavascriptInterface
        fun setAdSafeZone(active: Boolean) {
            adManager.setSafeZone(active, "")
        }

        @JavascriptInterface
        fun setAdSafeZone(active: Boolean, zoneName: String?) {
            adManager.setSafeZone(active, zoneName)
        }

        @JavascriptInterface
        fun showBannerAd(slotKey: String?) {
            adManager.showBanner(slotKey)
        }

        @JavascriptInterface
        fun showBannerAd(slotKey: String?, personalized: Boolean) {
            adManager.setPersonalizedConsent(personalized)
            adManager.showBanner(slotKey)
        }

        @JavascriptInterface
        fun hideBannerAd() {
            adManager.hideBanner()
        }

        @JavascriptInterface
        fun updateAdConsent(allowPersonalized: Boolean) {
            adManager.setPersonalizedConsent(allowPersonalized)
        }

        @JavascriptInterface
        fun requestAdPlacement(slotType: String?, zoneName: String?): String {
            return adManager.requestPlacement(slotType, zoneName).toString()
        }

        @JavascriptInterface
        fun requestPlayPurchase(productId: String?): String {
            return billingManager.requestPurchase(productId)
        }

        @JavascriptInterface
        fun getPlayProductDetailsJson(): String {
            return billingManager.getProductDetailsJson()
        }

        @JavascriptInterface
        fun restorePlayPurchases(): String {
            return billingManager.restorePurchases()
        }

        @JavascriptInterface
        fun haptic() {
            haptic("light")
        }

        @JavascriptInterface
        fun haptic(type: String?) {
            val normalized = type?.trim()?.lowercase().orEmpty()
            runOnUiThread {
                runCatching {
                    if (!::webView.isInitialized) return@runCatching
                    val feedbackConstant = when (normalized) {
                        "medium" -> HapticFeedbackConstants.CONTEXT_CLICK
                        "success" -> {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                                HapticFeedbackConstants.CONFIRM
                            } else {
                                HapticFeedbackConstants.KEYBOARD_TAP
                            }
                        }
                        else -> HapticFeedbackConstants.KEYBOARD_TAP
                    }
                    webView.performHapticFeedback(feedbackConstant)
                }
            }
        }

        @JavascriptInterface
        fun openAppSettings() {
            runOnUiThread {
                runCatching {
                    val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                        data = Uri.fromParts("package", packageName, null)
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    startActivity(intent)
                }.onFailure {
                    runCatching {
                        val fallback = Intent(Settings.ACTION_SETTINGS).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        startActivity(fallback)
                    }
                }
            }
        }

        @JavascriptInterface
        fun hasLocationPermission(): Boolean {
            return runCatching {
                hasFineLocationPermission() || hasCoarseLocationPermission()
            }.getOrDefault(false)
        }

        @JavascriptInterface
        fun requestLocationPermission() {
            runOnUiThread {
                if (hasFineLocationPermission() || hasCoarseLocationPermission()) {
                    startNativeLocationUpdatesInternal()
                    if (::webView.isInitialized) {
                        webView.evaluateJavascript(
                            "window.onOneoraNativeLocationResult && window.onOneoraNativeLocationResult(true);",
                            null
                        )
                    }
                    return@runOnUiThread
                }
                runCatching {
                    locationPermissionLauncher.launch(
                        arrayOf(
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                        )
                    )
                }.onFailure {
                    if (::webView.isInitialized) {
                        webView.evaluateJavascript(
                            "window.onOneoraNativeLocationResult && window.onOneoraNativeLocationResult(false);",
                            null
                        )
                    }
                }
            }
        }

        @JavascriptInterface
        fun isDeviceLocationEnabled(): Boolean {
            return isDeviceLocationEnabledInternal()
        }

        @JavascriptInterface
        fun openLocationSettings() {
            runOnUiThread {
                runCatching {
                    val intent = Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    startActivity(intent)
                }.onFailure {
                    openAppSettings()
                }
            }
        }

        @JavascriptInterface
        fun getNativeLocationJson(): String {
            return runCatching {
                getBestLastKnownLocation()?.let { locationToJson(it) } ?: ""
            }.getOrDefault("")
        }

        @JavascriptInterface
        fun startNativeLocationUpdates() {
            startNativeLocationUpdatesInternal()
        }

        @JavascriptInterface
        fun stopNativeLocationUpdates() {
            stopNativeLocationUpdatesInternal()
        }

        @JavascriptInterface
        fun exitApp() {
            runOnUiThread {
                finish()
            }
        }
    }

    override fun onDestroy() {
        stopNativeLocationUpdatesInternal()
        chunkedSaveFiles.values.forEach { runCatching { it.delete() } }
        chunkedSaveFiles.clear()
        pendingGeolocationOrigin = null
        pendingGeolocationCallback = null
        runCatching { adManager.onDestroy() }
        runCatching {
            // Only remove external opened docs; preserve fresh camera captures across process/activity restarts
            if (externalDocDir.exists()) externalDocDir.deleteRecursively()
        }
        runCatching { ioExecutor.shutdownNow() }
        runCatching {
            if (::webView.isInitialized) {
                (webView.parent as? ViewGroup)?.removeView(webView)
                webView.destroy()
            }
        }
        super.onDestroy()
    }
}
