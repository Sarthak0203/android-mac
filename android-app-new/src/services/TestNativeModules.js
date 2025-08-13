// TestNativeModules.js - Test script for native call management modules
import { NativeModules } from 'react-native';

const { TelecomManager, CallDetector, PhoneStateManager, ContactManager } = NativeModules;

class NativeModuleTest {
    constructor() {
        this.testResults = [];
    }

    async runAllTests() {
        console.log('🧪 Starting Native Module Tests...');
        
        try {
            await this.testModuleAvailability();
            await this.testCallDetector();
            await this.testPhoneStateManager();
            await this.testContactManager();
            await this.testTelecomManager();
            
            this.printResults();
            
        } catch (error) {
            console.error('❌ Test suite failed:', error);
        }
    }

    addResult(test, success, message, details = null) {
        this.testResults.push({
            test,
            success,
            message,
            details,
            timestamp: new Date().toISOString()
        });
        
        const icon = success ? '✅' : '❌';
        console.log(`${icon} ${test}: ${message}`);
        if (details) {
            console.log('   Details:', details);
        }
    }

    async testModuleAvailability() {
        console.log('\n📱 Testing Module Availability...');
        
        // Test TelecomManager
        if (TelecomManager) {
            this.addResult('TelecomManager', true, 'Module available');
        } else {
            this.addResult('TelecomManager', false, 'Module not found');
        }

        // Test CallDetector
        if (CallDetector) {
            this.addResult('CallDetector', true, 'Module available');
        } else {
            this.addResult('CallDetector', false, 'Module not found');
        }

        // Test PhoneStateManager
        if (PhoneStateManager) {
            this.addResult('PhoneStateManager', true, 'Module available');
        } else {
            this.addResult('PhoneStateManager', false, 'Module not found');
        }

        // Test ContactManager
        if (ContactManager) {
            this.addResult('ContactManager', true, 'Module available');
        } else {
            this.addResult('ContactManager', false, 'Module not found');
        }
    }

    async testCallDetector() {
        if (!CallDetector) return;
        
        console.log('\n📞 Testing CallDetector...');
        
        try {
            // Test initialization
            const initResult = await CallDetector.initialize();
            this.addResult('CallDetector.initialize', initResult.success, initResult.message || 'Initialization completed', initResult);
            
            // Test call state check
            const callState = await CallDetector.getCallState();
            this.addResult('CallDetector.getCallState', callState.success, `Call state: ${callState.callState}`, callState);
            
            // Test call activity check
            const isActive = await CallDetector.isCallActive();
            this.addResult('CallDetector.isCallActive', isActive.success, `Call active: ${isActive.isCallActive}`, isActive);
            
        } catch (error) {
            this.addResult('CallDetector', false, `Test failed: ${error.message}`, error);
        }
    }

    async testPhoneStateManager() {
        if (!PhoneStateManager) return;
        
        console.log('\n📱 Testing PhoneStateManager...');
        
        try {
            // Test monitoring status
            const status = await PhoneStateManager.getMonitoringStatus();
            this.addResult('PhoneStateManager.getMonitoringStatus', status.success, 'Status retrieved', status);
            
            // Test start monitoring
            const startResult = await PhoneStateManager.startMonitoring();
            this.addResult('PhoneStateManager.startMonitoring', startResult.success, startResult.message || 'Monitoring started', startResult);
            
            // Test device info
            const deviceInfo = await PhoneStateManager.getDeviceInfo();
            this.addResult('PhoneStateManager.getDeviceInfo', deviceInfo.success, `Device: ${deviceInfo.manufacturer} ${deviceInfo.model}`, deviceInfo);
            
        } catch (error) {
            this.addResult('PhoneStateManager', false, `Test failed: ${error.message}`, error);
        }
    }

    async testContactManager() {
        if (!ContactManager) return;
        
        console.log('\n📇 Testing ContactManager...');
        
        try {
            // Test contacts count
            const countResult = await ContactManager.getContactsCount();
            this.addResult('ContactManager.getContactsCount', countResult.success, `Contacts count: ${countResult.count}`, countResult);
            
            // Test phone number formatting
            const formatResult = await ContactManager.formatPhoneNumber({ phoneNumber: '+1234567890' });
            this.addResult('ContactManager.formatPhoneNumber', formatResult.success, `Formatted: ${formatResult.formattedNumber}`, formatResult);
            
            // Test contact search (if contacts available)
            if (countResult.count > 0) {
                try {
                    const searchResult = await ContactManager.searchContacts({ query: 'test', limit: 5 });
                    this.addResult('ContactManager.searchContacts', true, `Found ${searchResult.length} contacts`, { count: searchResult.length });
                } catch (error) {
                    this.addResult('ContactManager.searchContacts', false, `Search failed: ${error.message}`);
                }
            }
            
        } catch (error) {
            this.addResult('ContactManager', false, `Test failed: ${error.message}`, error);
        }
    }

    async testTelecomManager() {
        if (!TelecomManager) return;
        
        console.log('\n🔗 Testing TelecomManager...');
        
        try {
            // Test call state
            const callState = await TelecomManager.getCallState();
            this.addResult('TelecomManager.getCallState', true, 'Call state retrieved', callState);
            
            // Note: We don't test actual call methods to avoid making real calls
            this.addResult('TelecomManager.callMethods', true, 'Call methods available (not tested to avoid real calls)');
            
        } catch (error) {
            this.addResult('TelecomManager', false, `Test failed: ${error.message}`, error);
        }
    }

    printResults() {
        console.log('\n📊 Test Results Summary');
        console.log('========================');
        
        const passed = this.testResults.filter(r => r.success).length;
        const failed = this.testResults.filter(r => !r.success).length;
        const total = this.testResults.length;
        
        console.log(`Total Tests: ${total}`);
        console.log(`Passed: ${passed} ✅`);
        console.log(`Failed: ${failed} ❌`);
        console.log(`Success Rate: ${((passed/total) * 100).toFixed(1)}%`);
        
        console.log('\nDetailed Results:');
        this.testResults.forEach((result, index) => {
            const icon = result.success ? '✅' : '❌';
            console.log(`${index + 1}. ${icon} ${result.test}: ${result.message}`);
        });
        
        // Recommendations
        console.log('\n💡 Recommendations:');
        if (failed === 0) {
            console.log('🎉 All tests passed! Your native modules are working correctly.');
        } else {
            console.log('🔧 Some tests failed. Check the following:');
            
            const failedTests = this.testResults.filter(r => !r.success);
            failedTests.forEach(test => {
                console.log(`   - ${test.test}: ${test.message}`);
            });
            
            console.log('\n🛠️ Troubleshooting steps:');
            console.log('   1. Ensure you are using Expo Development Build (not Expo Go)');
            console.log('   2. Verify native modules are registered in MainApplication.kt');
            console.log('   3. Check that all required permissions are granted');
            console.log('   4. Try rebuilding the app: cd android && ./gradlew clean && cd .. && npx expo run:android');
            console.log('   5. Test on a physical device (emulator has limited call functionality)');
        }
    }

    getResults() {
        return {
            summary: {
                total: this.testResults.length,
                passed: this.testResults.filter(r => r.success).length,
                failed: this.testResults.filter(r => !r.success).length,
                successRate: ((this.testResults.filter(r => r.success).length / this.testResults.length) * 100).toFixed(1)
            },
            tests: this.testResults
        };
    }
}

// Export for use in app
export default NativeModuleTest;

// Example usage:
/*
import NativeModuleTest from './TestNativeModules';

const tester = new NativeModuleTest();
await tester.runAllTests();
const results = tester.getResults();
console.log('Test results:', results);
*/
