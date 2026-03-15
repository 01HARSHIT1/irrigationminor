/**
 * ESP32 Irrigation Sensor - Flow, Vibration, INA219
 * Outputs CSV every 1 second to Serial for Python bridge -> Backend API -> Live Sensor Data
 *
 * WIRING (Smart Irrigation Digital Twin):
 *   Flow (ZJ-S201):  Signal -> GPIO 27 (via 10k/15k divider), Red->5V, Black->GND
 *   ADXL335:         X->GPIO34, Y->GPIO35, Z->GPIO32, VCC->3.3V, GND->GND
 *   INA219:          SDA->GPIO21, SCL->GPIO22, VCC->3.3V, GND->GND
 */
#include <Wire.h>
#include <Adafruit_INA219.h>

#define USE_ARDUINO_FFT 1        // 1 = FFT + fault/cavitation features; 0 = backward compatible
#define USE_VIBRATION_SENSOR 1   // 1 = ADXL335 connected

#if USE_ARDUINO_FFT
#include <arduinoFFT.h>
#define FFT_SAMPLES 128
#define SAMPLING_FREQUENCY 500
#endif

#define FLOW_PIN 27              // ZJ-S201 signal (GPIO 27)
#define FLOW_DEBUG 0             // 0 = off, 1 = print pulse count
#define FLOW_CALIBRATION 7.5     // ZJ-S201: 7.5 pulses per L/min

#define X_PIN 34
#define Y_PIN 35
#define Z_PIN 32

#define FLOW_WINDOW 5
#if USE_ARDUINO_FFT
#define VIB_SAMPLES FFT_SAMPLES
#define VIB_SAMPLE_INTERVAL_US (1000000 / SAMPLING_FREQUENCY)  // 2000 us for 500 Hz
#else
#define VIB_SAMPLES 100
#define VIB_SAMPLE_INTERVAL_US 10000
#endif
#define FLOW_DEBOUNCE_MS 30   // Ignore pulses < 30ms apart (filters floating-pin noise when sensor removed)

volatile unsigned long pulseCount = 0;
volatile unsigned long lastPulseMicros = 0;

float flowBuffer[FLOW_WINDOW];
int bufferIndex = 0;
bool bufferFilled = false;

unsigned long lastMeasurementTime = 0;

Adafruit_INA219 ina219;

void IRAM_ATTR flowInterrupt()
{
    unsigned long now = micros();
    if (now - lastPulseMicros >= (unsigned long)FLOW_DEBOUNCE_MS * 1000) {
        pulseCount++;
        lastPulseMicros = now;
    }
}

void setup()
{
    Serial.begin(115200);
    delay(1000);

    pinMode(FLOW_PIN, INPUT_PULLUP);
    // RISING often works better than CHANGE for YF-S201 flow sensors
    attachInterrupt(digitalPinToInterrupt(FLOW_PIN), flowInterrupt, RISING);

    Wire.begin(21, 22);

    if (!ina219.begin())
    {
        Serial.println("INA219 NOT detected!");
    }
    else
    {
        Serial.println("INA219 detected successfully!");
    }

#if USE_ARDUINO_FFT
    Serial.println("Time(ms),FlowRate,FlowAvg5,FlowStabilityIndex,TotalVolume,FlowTrend,ZeroFlowSeconds,VibrationRMS,VibrationStdDev,VibrationPeak,CrestFactor,Current_mA,Voltage_V,Power_mW,EnergyPerLiter,DominantFrequency,SpectralEnergy,FaultType,CavitationFlag,FlowEfficiency,ElectricalLoadIndex,ThermalLoadProxy");
#else
    Serial.println("Time(ms),FlowRate,FlowAvg5,FlowStabilityIndex,TotalVolume,FlowTrend,ZeroFlowSeconds,VibrationRMS,VibrationStdDev,VibrationPeak,CrestFactor,Current_mA,Voltage_V,Power_mW,EnergyPerLiter");
#endif
}

void loop()
{
    unsigned long currentTime = millis();

    if (currentTime - lastMeasurementTime >= 1000)
    {
        lastMeasurementTime = currentTime;

        // FLOW SENSOR
        noInterrupts();
        unsigned long count = pulseCount;
        pulseCount = 0;
        interrupts();

        float flowRate = count / FLOW_CALIBRATION;

#if FLOW_DEBUG
        Serial.print("# Pulses: ");
        Serial.println(count);
#endif

        static float previousFlow = 0;
        float flowTrend = flowRate - previousFlow;
        previousFlow = flowRate;

        static float totalVolume = 0;
        totalVolume += flowRate / 60.0;

        static int zeroFlowSeconds = 0;

        if (flowRate < 0.01)
            zeroFlowSeconds++;
        else
            zeroFlowSeconds = 0;

        // When zero flow for 2+ sec, clear buffer so FlowAvg5 drops to 0 quickly (sensor removed)
        if (zeroFlowSeconds >= 2) {
            for (int i = 0; i < FLOW_WINDOW; i++)
                flowBuffer[i] = 0;
            bufferIndex = 0;
            bufferFilled = false;
        }

        flowBuffer[bufferIndex] = flowRate;
        bufferIndex++;

        if (bufferIndex >= FLOW_WINDOW)
        {
            bufferIndex = 0;
            bufferFilled = true;
        }

        int validSize = bufferFilled ? FLOW_WINDOW : bufferIndex;

        float sum = 0;

        for (int i = 0; i < validSize; i++)
            sum += flowBuffer[i];

        float flowAvg = validSize > 0 ? sum / validSize : 0;

        float variance = 0;

        for (int i = 0; i < validSize; i++)
            variance += pow(flowBuffer[i] - flowAvg, 2);

        float flowStabilityIndex = validSize > 0 ? sqrt(variance / validSize) : 0;

        // VIBRATION SENSOR - only read when connected (otherwise pins float -> fake noise)
        float vibRMS = 0;
        float vibStdDev = 0;
        float vibPeak = 0;
        float crestFactor = 0;
#if USE_ARDUINO_FFT
        float dominantFrequency = 0;
        float spectralEnergy = 0;
        const char* faultType = "normal";
        int cavitationFlag = 0;
        float flowEfficiency = 0;
        float electricalLoadIndex = 0;
        float thermalLoadProxy = 0;
#endif

#if USE_VIBRATION_SENSOR
        float vibValues[VIB_SAMPLES];
        float vibSum = 0;
        float vibSumSq = 0;
        float prevX = 0, prevY = 0, prevZ = 0;

        for (int i = 0; i < VIB_SAMPLES; i++)
        {
            int xRaw = analogRead(X_PIN);
            int yRaw = analogRead(Y_PIN);
            int zRaw = analogRead(Z_PIN);

            float xVolt = xRaw * (3.3 / 4095.0);
            float yVolt = yRaw * (3.3 / 4095.0);
            float zVolt = zRaw * (3.3 / 4095.0);

            float xC = xVolt - 1.65;
            float yC = yVolt - 1.65;
            float zC = zVolt - 1.65;

            float dx = xC - prevX;
            float dy = yC - prevY;
            float dz = zC - prevZ;

            prevX = xC;
            prevY = yC;
            prevZ = zC;

            float mag = sqrt(dx * dx + dy * dy + dz * dz);
            vibValues[i] = mag;
            vibSum += mag;
            vibSumSq += mag * mag;

            if (mag > vibPeak)
                vibPeak = mag;

            delayMicroseconds(VIB_SAMPLE_INTERVAL_US);
        }

        float vibMean = vibSum / VIB_SAMPLES;
        vibRMS = sqrt(vibSumSq / VIB_SAMPLES);
        float vibVariance = (vibSumSq / VIB_SAMPLES) - (vibMean * vibMean);
        vibStdDev = vibVariance > 0 ? sqrt(vibVariance) : 0;
        crestFactor = vibRMS > 0 ? vibPeak / vibRMS : 0;

#if USE_ARDUINO_FFT
        // FFT: compute DominantFrequency and SpectralEnergy
        double vReal[FFT_SAMPLES];
        double vImag[FFT_SAMPLES];
        for (int i = 0; i < FFT_SAMPLES; i++) {
            vReal[i] = (double)vibValues[i];
            vImag[i] = 0;
        }
        ArduinoFFT<double> FFT = ArduinoFFT<double>(vReal, vImag, FFT_SAMPLES, SAMPLING_FREQUENCY);
        FFT.windowing(FFTWindow::Hamming, FFTDirection::Forward);
        FFT.compute(FFTDirection::Forward);
        FFT.complexToMagnitude();
        dominantFrequency = FFT.majorPeak();
        spectralEnergy = 0;
        for (int i = 0; i < FFT_SAMPLES / 2; i++)
            spectralEnergy += vReal[i] * vReal[i];
        spectralEnergy = sqrt(spectralEnergy);

        // Motor fault detection: pump shaft ~48Hz (2880 RPM)
        // 40-55 Hz -> rotor imbalance | 90-110 Hz -> shaft misalignment | >200 Hz -> bearing wear
        if (dominantFrequency > 200)
            faultType = "bearing_wear";
        else if (dominantFrequency >= 90 && dominantFrequency <= 110)
            faultType = "misalignment";
        else if (dominantFrequency >= 40 && dominantFrequency <= 55)
            faultType = "imbalance";
        else
            faultType = "normal";
#endif
#endif

        // INA219
        float current_mA = ina219.getCurrent_mA();
        float voltage_V = ina219.getBusVoltage_V();
        float power_mW = ina219.getPower_mW();

        float energyPerLiter = 0;

        float power_W = power_mW / 1000.0;

        if (flowRate > 0.01)
            energyPerLiter = power_W / (flowRate * 60.0);

#if USE_ARDUINO_FFT
        // Cavitation: FlowStabilityIndex high + VibrationStdDev high + FlowTrend negative
        if (flowStabilityIndex > 0.5 && vibStdDev > 0.15 && flowTrend < -0.1)
            cavitationFlag = 1;

        // Edge features: FlowEfficiency=FlowRate/Current_mA, ElectricalLoadIndex=Power_mW/Voltage_V, ThermalLoadProxy=I^2
        flowEfficiency = (current_mA > 1) ? flowRate / current_mA : 0;
        electricalLoadIndex = (voltage_V > 0.1) ? power_mW / voltage_V : 0;
        thermalLoadProxy = current_mA * current_mA;
#endif

        // CSV OUTPUT
        Serial.print(currentTime);
        Serial.print(",");
        Serial.print(flowRate);
        Serial.print(",");
        Serial.print(flowAvg);
        Serial.print(",");
        Serial.print(flowStabilityIndex);
        Serial.print(",");
        Serial.print(totalVolume);
        Serial.print(",");
        Serial.print(flowTrend);
        Serial.print(",");
        Serial.print(zeroFlowSeconds);
        Serial.print(",");
        Serial.print(vibRMS);
        Serial.print(",");
        Serial.print(vibStdDev);
        Serial.print(",");
        Serial.print(vibPeak);
        Serial.print(",");
        Serial.print(crestFactor);
        Serial.print(",");
        Serial.print(current_mA);
        Serial.print(",");
        Serial.print(voltage_V);
        Serial.print(",");
        Serial.print(power_mW);
        Serial.print(",");
        Serial.print(energyPerLiter);
#if USE_ARDUINO_FFT
        Serial.print(",");
        Serial.print(dominantFrequency);
        Serial.print(",");
        Serial.print(spectralEnergy);
        Serial.print(",");
        Serial.print(faultType);
        Serial.print(",");
        Serial.print(cavitationFlag);
        Serial.print(",");
        Serial.print(flowEfficiency);
        Serial.print(",");
        Serial.print(electricalLoadIndex);
        Serial.print(",");
        Serial.println(thermalLoadProxy);
#else
        Serial.println();
#endif
    }
}
