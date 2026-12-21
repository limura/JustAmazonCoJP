[
    {
        "id": 100,
        "priority": 1,
        "condition": {
            "regexFilter": "^https?://www\\.amazon\\.co\\.jp/s\\?([^#]*&)?k=",
            "resourceTypes": ["main_frame"]
        },
        "action": {
            "type": "redirect",
            "redirect": {
                "transform": {
                    "queryTransform": {
                        "addOrReplaceParams": [
                            {
                                "key": "rh",
                                "value": "p_6:AN1VRQENFRJN5"
                            }
                        ]
                    }
                }
            }
        }
    },
    {
        "id": 101,
        "priority": 4,
        "condition": {
            "regexFilter": "^https?://www\\.amazon\\.co\\.jp/s\\?([^#]*&)?i=bazaar(&|$)",
            "resourceTypes": ["main_frame"]
        },
        "action": {
            "type": "allow"
        }
    }
]
