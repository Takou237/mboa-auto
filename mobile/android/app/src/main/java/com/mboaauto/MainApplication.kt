package com.mboaauto

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.facebook.react.modules.network.OkHttpClientFactory
import com.facebook.react.modules.network.OkHttpClientProvider
import java.io.IOException
import java.net.Proxy
import java.net.ProxySelector
import java.net.SocketAddress
import java.net.URI

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
          add(VoiceRecorderPackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    configureLoopbackProxyBypass()
    loadReactNative(this)
  }

  /**
   * Ensures loopback addresses (localhost / 127.0.0.1 used by adb reverse for Metro and local API)
   * bypass any carrier APN HTTP proxy (e.g. mobile data proxies returning 504 on localhost).
   */
  private fun configureLoopbackProxyBypass() {
    val defaultSelector = ProxySelector.getDefault()
    val loopbackHosts = setOf("localhost", "127.0.0.1", "::1", "10.0.2.2", "10.0.3.2")
    val selector = object : ProxySelector() {
      override fun select(uri: URI?): List<Proxy> {
        val host = uri?.host?.lowercase()
        if (host != null && host in loopbackHosts) {
          return listOf(Proxy.NO_PROXY)
        }
        return defaultSelector?.select(uri) ?: listOf(Proxy.NO_PROXY)
      }

      override fun connectFailed(uri: URI?, sa: SocketAddress?, ioe: IOException?) {
        defaultSelector?.connectFailed(uri, sa, ioe)
      }
    }

    OkHttpClientProvider.setOkHttpClientFactory(
      OkHttpClientFactory {
        OkHttpClientProvider.createClientBuilder(applicationContext)
          .proxySelector(selector)
          .build()
      },
    )
  }
}
