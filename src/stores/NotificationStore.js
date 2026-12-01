import {makeAutoObservable} from "mobx";

class NotificationStore {
  notification;
  error;
  fadeError = false;
  redirect = false;

  constructor(rootStore) {
    makeAutoObservable(this);

    this.rootStore = rootStore;
  }

  SetNotificationMessage({message, redirect=false}) {
    this.notification = message;
    this.error = "";
    this.redirect = redirect;
  }

  SetErrorMessage({message, fade=false, redirect=false}) {
    this.notification = "";
    this.error = message;
    this.redirect = redirect;
    this.fadeError = fade;
  }

  ClearMessage() {
    this.notification = "";
    this.error = "";
    this.redirect = false;
  }

  ChangeRoute() {
    if(this.redirect) {
      this.redirect = false;
    } else {
      this.ClearMessage();
    }
  }
}

export default NotificationStore;
