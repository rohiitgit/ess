import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { leaveService } from '../services/api';

const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch notifications for managers/admins
  const fetchNotifications = async () => {
    if (!user || (user.role !== 'manager' && user.role !== 'admin')) {
      return;
    }

    try {
      // Get pending leave requests as notifications
      const response = await leaveService.getTeamLeaves('pending', 1, 20);
      const pendingLeaves = response.data.leaves || [];

      const notifications = pendingLeaves.map(leave => ({
        id: `leave-${leave.id}`,
        type: 'leave_approval',
        title: 'New Leave Request',
        message: `${leave.employee_first_name} ${leave.employee_last_name} requested ${leave.leave_type.replace('_', ' ')}`,
        timestamp: new Date(leave.applied_at),
        isRead: false,
        data: leave,
        priority: getDaysSinceApplied(leave.applied_at) >= 3 ? 'high' : 'normal'
      }));

      // Add urgent notifications for leaves pending > 3 days
      const urgentNotifications = notifications.filter(notif => notif.priority === 'high');

      setNotifications(notifications);
      setUnreadCount(notifications.length);

      // You could add more notification types here:
      // - Team member birthdays
      // - Important announcements
      // - System maintenance alerts
      // - Leave balance warnings

    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    }
  };

  const getDaysSinceApplied = (appliedDate) => {
    const applyDate = new Date(appliedDate);
    return Math.floor((new Date() - applyDate) / (1000 * 60 * 60 * 24));
  };

  const markAsRead = (notificationId) => {
    setNotifications(prev =>
      prev.map(notif =>
        notif.id === notificationId ? { ...notif, isRead: true } : notif
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(notif => ({ ...notif, isRead: true })));
    setUnreadCount(0);
  };

  const clearNotification = (notificationId) => {
    setNotifications(prev => prev.filter(notif => notif.id !== notificationId));
    setUnreadCount(prev => {
      const notif = notifications.find(n => n.id === notificationId);
      return notif && !notif.isRead ? Math.max(0, prev - 1) : prev;
    });
  };

  const addNotification = (notification) => {
    const newNotification = {
      id: `manual-${Date.now()}`,
      timestamp: new Date(),
      isRead: false,
      priority: 'normal',
      ...notification
    };

    setNotifications(prev => [newNotification, ...prev]);
    setUnreadCount(prev => prev + 1);
  };

  // Fetch notifications on mount and when user changes
  useEffect(() => {
    if (user) {
      fetchNotifications();

      // Set up polling for real-time updates (every 30 seconds)
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  // Simulated real-time notifications
  useEffect(() => {
    if (user?.role === 'manager' || user?.role === 'admin') {
      // Simulate receiving new notifications
      const simulateNotifications = () => {
        const randomTypes = [
          {
            type: 'leave_approval',
            title: 'Leave Request Approved',
            message: 'Your approval for John Doe\'s sick leave has been processed'
          },
          {
            type: 'team_update',
            title: 'Team Update',
            message: 'New team member Sarah Wilson has joined your department'
          },
          {
            type: 'system',
            title: 'System Maintenance',
            message: 'Scheduled maintenance tonight from 10 PM to 2 AM'
          }
        ];

        // Randomly add a notification (5% chance every 30 seconds)
        if (Math.random() < 0.05) {
          const randomNotif = randomTypes[Math.floor(Math.random() * randomTypes.length)];
          // Commented out to avoid spam during demo
          // addNotification(randomNotif);
        }
      };

      const simulationInterval = setInterval(simulateNotifications, 30000);
      return () => clearInterval(simulationInterval);
    }
  }, [user]);

  const value = {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    clearNotification,
    addNotification,
    refreshNotifications: fetchNotifications
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export default NotificationProvider;