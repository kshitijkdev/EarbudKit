package expo.modules.earbudnative

import org.junit.Assert.*
import org.junit.Test

class TelemetryTest {
    @Test fun missingBatteryIsNotEmpty() {
        for (invalid in listOf(null, -1, 101)) assertNull(EarbudSecurityUtils.clampBattery(invalid))
        for (valid in listOf(0, 50, 100)) assertEquals(valid, EarbudSecurityUtils.clampBattery(valid))
    }

    @Test fun signalIsBounded() {
        assertEquals(-100, EarbudSecurityUtils.clampRssi(-120))
        assertEquals(-20, EarbudSecurityUtils.clampRssi(10))
        assertEquals(-67, EarbudSecurityUtils.clampRssi(-67))
    }

    @Test fun deviceIdentifiersAreNormalized() {
        assertNull(EarbudSecurityUtils.sanitizeMacAddress("not an address"))
        assertEquals("AA:BB:CC:DD:EE:FF", EarbudSecurityUtils.sanitizeMacAddress("aa:bb:cc:dd:ee:ff"))
    }
}
