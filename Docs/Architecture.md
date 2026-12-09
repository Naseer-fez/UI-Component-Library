## Project Info
This project is a Frontend Component Library/Framework that provides developers with a variety of components to add to their webpages.
____
### Project Structure
Tests/<br>
&emsp;-> This folder contains all the test files used for checking the conversion of the design onto the HTML.
<br>Assets/<br>
&emsp;->This folder contains all the raw assets like design files, information, etc.
<b>Remaining folders are the raw component folders<br>
Button,Table,Card etc
 </b>
____
### API Structure
Each component will have a <b>Common Gateway Interface</b>, in which all components share a similar API to be called, where the <b>First Argument</b> decides the design of the component and the next argument decides the attributes of the design.
___
### Arguments Structure
```javascript
import {UI} from Designs

UI.create<compoent>("<componenttype>",{__CompoentAttributes__});
``` 
This abstraction is a variable example of how the components are designed.
#### Flow of the Components Design
- The user calls the component.
- The component reads the first argument and proceeds to call the associated function, passing in the attributes directly.
- This associated function initializes the class and passes in these attributes.
- The class reads the attribute flags, handles mistakes and default values, and then builds the desired component to be used.
- This component is added to the DOM using setter functions.
____
### Component Attributes Structure
Component attributes will take a dictionary as an argument, and the values of this dictionary are again another dictionary.
Example
```javascript
{
    colours:{sides:[yello,red,black]},
}
## Note: this is an example and not a recommendation
```
#### Class Structure for handling
For each attribute inside the component class, another function will be designated, and finally, combining all the premises, the design will be completed.
Example
```javascript
class Button {
    constructor(attributes) {
        this.attributes = attributes;
    }

    processColours() {}

    processDimensions() {}

    processTypography() {}

    processBehaviour() {}

    render() {}
}
## Note: this is an example and not a recommendation
```
___

