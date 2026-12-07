<template>
  <div id="app" class="is-unselectable">
    <nprogress-container></nprogress-container>
    <navbar :show="true"></navbar>
    <sidebar :show="sidebar.opened && !sidebar.hidden"></sidebar>
    <app-main></app-main>
  </div>
</template>

<script>
import NprogressContainer from 'vue-nprogress/src/NprogressContainer'
import { Navbar, Sidebar, AppMain, FooterBar } from 'components/layout/'
import { mapGetters, mapActions } from 'vuex'

export default {
  components: {
    Navbar,
    Sidebar,
    AppMain,
    FooterBar,
    NprogressContainer
  },

  beforeMount () {
    const { body } = document
    const WIDTH = 757
    const RATIO = 3

    const handler = () => {
      if (!document.hidden) {
        let rect = body.getBoundingClientRect()
        let isMobile = rect.width - RATIO < WIDTH
        this.toggleDevice(isMobile ? 'mobile' : 'other')
        this.toggleSidebar({
          opened: !isMobile
        })
      }
    }

    document.addEventListener('visibilitychange', handler)
    window.addEventListener('DOMContentLoaded', handler)
    window.addEventListener('resize', handler)
  },
  computed: mapGetters({
    sidebar: 'sidebar'
  }),

  methods: mapActions([
    'toggleDevice',
    'toggleSidebar'
  ])
}
</script>

<style lang="scss">
@import '~animate.css';
$iransans-font-path: 'assets/fonts';
@import '~iransans-fontface/css/iransans/sass/iransans-fontface-regular';
.animated {
  animation-duration: .377s;
}

@import '~bulma';

// ---------------------------------------------------------------------------
// Legacy compatibility: bulma >= 0.4 dropped the old `.control.has-addons`
// pattern (flat .input/.button children) used by the app's markup. These are
// the original bulma 0.3 styles, kept so existing views render as designed.
// ---------------------------------------------------------------------------
.control {
  &.has-addons {
    display: flex;
    justify-content: flex-start;
    .button,
    .input,
    .select {
      border-radius: 0;
      margin-right: -1px;
      width: auto;
      &:hover {
        z-index: 2;
      }
      &:focus,
      &:active {
        z-index: 3;
      }
      &:first-child {
        border-radius: $input-radius 0 0 $input-radius;
        select {
          border-radius: $input-radius 0 0 $input-radius;
        }
      }
      &:last-child {
        border-radius: 0 $input-radius $input-radius 0;
        select {
          border-radius: 0 $input-radius $input-radius 0;
        }
      }
      &.is-expanded {
        flex-grow: 1;
        flex-shrink: 0;
      }
    }
    .select select {
      &:hover {
        z-index: 2;
      }
      &:focus,
      &:active {
        z-index: 3;
      }
    }
    &.has-addons-centered {
      justify-content: center;
    }
    &.has-addons-right {
      justify-content: flex-end;
    }
    &.has-addons-fullwidth {
      .button,
      .input,
      .select {
        flex-grow: 1;
        flex-shrink: 0;
      }
    }
  }
  &.is-expanded {
    flex-grow: 1;
    flex-shrink: 1;
  }
}

$fa-font-path: "assets/fonts" !default;
@import '~font-awesome/scss/font-awesome';

html {
  background-color: whitesmoke;
}

.nprogress-container {
  position: fixed !important;
  width: 100%;
  height: 50px;
  z-index: 2048;
  pointer-events: none;

  #nprogress {
    $color: #48e79a;

    .bar {
      background: $color;
    }
    .peg {
      box-shadow: 0 0 10px $color, 0 0 5px $color;
    }

    .spinner-icon {
      border-top-color: $color;
      border-left-color: $color;
    }
  }
}

.p-datetime-picker-input-group input {
  display: table !important;
}
.control {
  text-align: right;
}
.dropdown {
  left: auto !important;
}
.notifications {
  right: auto !important;
  top: auto !important;
  
  left: 0px !important;
  bottom: 50px !important;
}
body, button, input, select, textarea {
  font-family: "IRANSansWeb";
}
.modal-content {
  overflow: visible !important;
}
.disable-event {
  pointer-events: none;
  background-color: whitesmoke;
}
.disable-event input, .disable-event span {
  background-color: whitesmoke;
  color: #7a7a7a;
}
tr.is-empty>td>section.section {
  padding: 0px;
}
.p-datetime-picker-container {
  position: sticky !important;
}
.p-datetime-picker-time .p-datetime-picker-time-h, .p-datetime-picker-time .p-datetime-picker-time-m {
  font-family: inherit !important;
}
.vpd-weekday {
  float:  left !important;
}
.vpd-day {
  float:  left !important;
}
</style>
