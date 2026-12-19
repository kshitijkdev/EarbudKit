package expo.modules.earbudnative

import android.bluetooth.*
import android.content.Context
import java.util.UUID
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

// One short read-only transaction. Never infer component identity from GATT order.
internal class BudBattery : BluetoothGattCallback() {
    private val battery = UUID.fromString("0000180f-0000-1000-8000-00805f9b34fb")
    private val level = UUID.fromString("00002a19-0000-1000-8000-00805f9b34fb")
    private val description = UUID.fromString("00002901-0000-1000-8000-00805f9b34fb")
    private val done = CountDownLatch(1)
    private val readings = mutableListOf<Map<String,Any>>()
    private val queue = java.util.ArrayDeque<BluetoothGattCharacteristic>()
    private var label = ""

    fun read(context: Context, address: String): List<Map<String,Any>> {
        val adapter = context.getSystemService(BluetoothManager::class.java).adapter ?: return emptyList()
        val device = adapter.bondedDevices.firstOrNull { it.address.equals(address,true) } ?: return emptyList()
        val gatt = device.connectGatt(context,false,this,BluetoothDevice.TRANSPORT_LE) ?: return emptyList()
        return try {
            if (done.await(10,TimeUnit.SECONDS)) readings.toList() else emptyList()
        } finally {
            gatt.close()
        }
    }

    private fun attempt(block: () -> Boolean) {
        try { if (!block()) done.countDown() } catch (_: Exception) { done.countDown() }
    }

    override fun onConnectionStateChange(g: BluetoothGatt, status: Int, state: Int) {
        if (status != 0 || state == BluetoothProfile.STATE_DISCONNECTED) done.countDown()
        else if (state == BluetoothProfile.STATE_CONNECTED) attempt { g.discoverServices() }
    }

    override fun onServicesDiscovered(g: BluetoothGatt, status: Int) {
        if (status == 0) queue.addAll(g.services.filter { it.uuid == battery }
            .flatMap { it.characteristics }.filter { it.uuid == level }.take(8))
        next(g)
    }

    private fun next(g: BluetoothGatt) {
        val ch = queue.poll() ?: return done.countDown()
        label = ""
        attempt {
            val desc = ch.getDescriptor(description)
            (desc != null && g.readDescriptor(desc)) || g.readCharacteristic(ch)
        }
    }

    @Suppress("DEPRECATION")
    override fun onDescriptorRead(g: BluetoothGatt, d: BluetoothGattDescriptor, status: Int) {
        if (status == 0) label = d.value?.toString(Charsets.UTF_8)?.trim()?.take(40).orEmpty()
        attempt { g.readCharacteristic(d.characteristic) }
    }

    @Suppress("DEPRECATION")
    override fun onCharacteristicRead(g: BluetoothGatt, c: BluetoothGattCharacteristic, status: Int) {
        val percent = c.value?.singleOrNull()?.toInt()
        if (status == 0 && percent != null && percent in 0..100)
            readings.add(mapOf("label" to label, "percent" to percent))
        next(g)
    }
}
