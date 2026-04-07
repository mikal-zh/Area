# 🔒 Quick Start: Login and Applet Creation Flow

This guide summarizes the key steps for a new user to get authenticated and create their first Applet, based on the defined routing structure.

---

## I. New User and Authentication

### 1. Arriving at the Site:
* **Path:** `/` (Root)
* The user lands here and is instantly redirected (via `<AuthRedirect />`) either to the registration page or the general Explore page if they are not logged in.

### 2. Account Creation (New Users):
* **Access URL:** `/register`
* **Guardrail:** Access to this page is blocked by `<PublicOnlyRoute />` if the user is already logged in (they are redirected to a protected area like `/myapplets`).

### 3. Logging In (Returning Users):
* **Access URL:** `/login`
* **Guardrail:** Similar to `/register`, this page is inaccessible to logged-in users.

> **Result:** Upon successful login, the user gains access to all routes protected by `<ProtectedRoute />`. Welcome to the private party.

---

## II. Creating a New Applet

The core functionality of the platform is located within the protected user space.

### 1. Preparation: Connecting Services
* **Access URL:** `/myservices`
* The user must first link the necessary third-party services (e.g., Google, Twitter, etc.) to grant the Applets required permissions.

### 2. Launching the Applet Builder (AREA)
* **Access URL:** `/area`
* This is the main construction zone where the user defines the logic: *"If [Action Service 1] occurs, then [Reaction Service 2] executes."*

### 3. Verification and Management
* **Access URL:** `/myapplets`
* Once saved, the Applet appears in this list. The user can activate, deactivate, or modify it at any time.

---

### 🚨 Quick Catch: Access Control

Any attempt to access protected paths (`/area`, `/myapplets`, `/myservices`, or `/profile`) without being logged in will trigger a forced redirect to `/login` thanks to the `<ProtectedRoute />` component. *No unauthorized peeking allowed!*

![User Journey](../doc/image.png)