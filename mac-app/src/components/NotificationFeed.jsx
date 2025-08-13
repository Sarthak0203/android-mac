import React, { useState, useMemo } from 'react';

function NotificationFeed({ notifications, settings }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterApp, setFilterApp] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  // Get unique apps for filter dropdown
  const uniqueApps = useMemo(() => {
    const apps = [...new Set(notifications.map(n => n.app))];
    return apps.sort();
  }, [notifications]);

  // Filter and sort notifications
  const filteredNotifications = useMemo(() => {
    let filtered = notifications.filter(notification => {
      const matchesSearch = searchTerm === '' || 
        notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        notification.body.toLowerCase().includes(searchTerm.toLowerCase()) ||
        notification.app.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesApp = filterApp === '' || notification.app === filterApp;
      
      return matchesSearch && matchesApp;
    });

    // Sort notifications
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return b.timestamp - a.timestamp;
        case 'oldest':
          return a.timestamp - b.timestamp;
        case 'app':
          return a.app.localeCompare(b.app);
        default:
          return b.timestamp - a.timestamp;
      }
    });

    return filtered;
  }, [notifications, searchTerm, filterApp, sortBy]);

  const clearSearch = () => {
    setSearchTerm('');
    setFilterApp('');
  };

  const copyNotification = (notification) => {
    const text = `${notification.app}: ${notification.title}\n${notification.body}`;
    navigator.clipboard.writeText(text).then(() => {
      // Could show a toast notification here
      console.log('Notification copied to clipboard');
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Notifications</h1>
            <p className="text-gray-400">
              {filteredNotifications.length} of {notifications.length} notifications
            </p>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className={`status-indicator ${
              settings.notifications ? 'status-connected' : 'status-disconnected'
            }`} />
            <span className="text-sm text-gray-300">
              Sync {settings.notifications ? 'Enabled' : 'Disabled'}
            </span>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <input
              type="text"
              placeholder="Search notifications..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <select
            value={filterApp}
            onChange={(e) => setFilterApp(e.target.value)}
            className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Apps</option>
            {uniqueApps.map(app => (
              <option key={app} value={app}>{app}</option>
            ))}
          </select>
          
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="app">By App Name</option>
          </select>
        </div>

        {(searchTerm || filterApp) && (
          <div className="mt-4 flex items-center space-x-2">
            <span className="text-sm text-gray-400">Active filters:</span>
            {searchTerm && (
              <span className="px-2 py-1 bg-blue-600 text-white text-xs rounded-full">
                Search: {searchTerm}
              </span>
            )}
            {filterApp && (
              <span className="px-2 py-1 bg-green-600 text-white text-xs rounded-full">
                App: {filterApp}
              </span>
            )}
            <button
              onClick={clearSearch}
              className="text-xs text-blue-400 hover:text-blue-300"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Notifications List */}
      <div className="space-y-4">
        {filteredNotifications.length === 0 ? (
          <div className="bg-gray-800 rounded-lg p-8 border border-gray-700 text-center">
            <div className="text-4xl mb-4">
              {notifications.length === 0 ? '🔔' : '🔍'}
            </div>
            <h3 className="text-lg font-medium text-white mb-2">
              {notifications.length === 0 
                ? 'No notifications yet'
                : 'No notifications match your filters'
              }
            </h3>
            <p className="text-gray-400">
              {notifications.length === 0
                ? 'Notifications from your Android device will appear here once connected'
                : 'Try adjusting your search terms or filters'
              }
            </p>
          </div>
        ) : (
          filteredNotifications.map((notification, index) => (
            <NotificationCard
              key={`${notification.timestamp}-${index}`}
              notification={notification}
              onCopy={() => copyNotification(notification)}
            />
          ))
        )}
      </div>

      {/* Statistics */}
      {notifications.length > 0 && (
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h2 className="text-lg font-semibold text-white mb-4">Statistics</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-400">
                {notifications.length}
              </div>
              <div className="text-sm text-gray-400">Total Notifications</div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-green-400">
                {uniqueApps.length}
              </div>
              <div className="text-sm text-gray-400">Apps</div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-400">
                {notifications.filter(n => {
                  const today = new Date().toDateString();
                  return new Date(n.timestamp).toDateString() === today;
                }).length}
              </div>
              <div className="text-sm text-gray-400">Today</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NotificationCard({ notification, onCopy }) {
  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) {
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else if (diffHours > 0) {
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      if (diffMinutes > 0) {
        return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
      } else {
        return 'Just now';
      }
    }
  };

  const getAppIcon = (appName, notification) => {
    const appIcons = {
      'WhatsApp': '💬',
      'Telegram': '✈️',
      'Signal': '🔐',
      'Gmail': '📧',
      'SMS': '💬',
      'Phone': notification?.callType === 'incoming' ? '📞' : notification?.callType === 'outgoing' ? '📲' : '📞',
      'Calendar': '📅',
      'default': '📱'
    };
    
    return appIcons[appName] || appIcons.default;
  };

  const getCallTypeIndicator = (notification) => {
    if (notification.callType) {
      const indicators = {
        'incoming': '📞 Incoming',
        'outgoing': '📲 Outgoing',
        'missed': '📵 Missed',
      };
      return indicators[notification.callType] || '📞 Call';
    }
    return null;
  };

  return (
    <div className="notification-item group">
      <div className="flex items-start space-x-3">
        <div className="text-2xl">
          {getAppIcon(notification.app, notification)}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <span className="font-medium text-white">{notification.app}</span>
              {getCallTypeIndicator(notification) && (
                <span className="px-2 py-1 bg-blue-700 text-xs text-blue-200 rounded-full">
                  {getCallTypeIndicator(notification)}
                </span>
              )}
              <span className="px-2 py-1 bg-gray-700 text-xs text-gray-300 rounded-full">
                {formatTime(notification.timestamp)}
              </span>
            </div>
            
            <button
              onClick={onCopy}
              className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-1 text-gray-400 hover:text-white"
              title="Copy to clipboard"
            >
              📋
            </button>
          </div>
          
          <h3 className="text-sm font-medium text-blue-400 mb-1">
            {notification.title || 'No Title'}
          </h3>
          
          <p className="text-sm text-gray-300 leading-relaxed">
            {notification.body || 'No content'}
          </p>
          
          {/* Show additional call details if available */}
          {notification.phoneNumber && (
            <div className="mt-2 text-xs text-gray-400 flex items-center space-x-2">
              <span>📞 {notification.phoneNumber}</span>
              {notification.contactName && (
                <span>• {notification.contactName}</span>
              )}
            </div>
          )}
          
          <div className="mt-2 text-xs text-gray-500">
            {new Date(notification.timestamp).toLocaleString()}
          </div>
        </div>
      </div>
    </div>
  );
}

export default NotificationFeed;
